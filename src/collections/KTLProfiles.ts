import { APIError, type CollectionConfig, type PayloadRequest } from 'payload'
import {
  assertKTLAccess,
  ktlCreate,
  ktlProfileRead,
  currentKTLUser,
  ktlWrite,
  relationID,
} from '../access/ktl'
import { auditChange } from '../lib/ktl/audit'
import { scoreKTL } from '../lib/ktl/score'

const answerFields = [
  {
    name: 'question',
    type: 'relationship' as const,
    relationTo: 'ktl-questions' as const,
    required: true,
  },
  { name: 'level', type: 'number' as const, required: true, min: 0, max: 4 },
  { name: 'questionCode', type: 'text' as const },
  { name: 'questionTitle', type: 'text' as const },
  { name: 'answerText', type: 'text' as const },
]
const productFields = [
  {
    name: 'competitorProducts',
    type: 'relationship' as const,
    relationTo: 'ktl-reference-lists' as const,
    hasMany: true,
  },
  {
    name: 'axProducts',
    type: 'relationship' as const,
    relationTo: 'ktl-reference-lists' as const,
    hasMany: true,
  },
  {
    name: 'cxProducts',
    type: 'relationship' as const,
    relationTo: 'ktl-reference-lists' as const,
    hasMany: true,
  },
  {
    name: 'rxProducts',
    type: 'relationship' as const,
    relationTo: 'ktl-reference-lists' as const,
    hasMany: true,
  },
]

async function validateProducts(req: PayloadRequest, data: Record<string, unknown>) {
  for (const [field, kind] of [
    ['competitorProducts', 'competitor'],
    ['axProducts', 'ax'],
    ['cxProducts', 'cx'],
    ['rxProducts', 'rx'],
  ] as const) {
    if (data[field] === undefined) continue
    if (!Array.isArray(data[field])) throw new APIError('Invalid product selection.', 400)
    for (const value of data[field]) {
      const id = relationID(value)
      if (!id) throw new APIError('Invalid product selection.', 400)
      const product = await req.payload.findByID({
        collection: 'ktl-reference-lists',
        id,
        depth: 0,
        overrideAccess: true,
        req,
      })
      if (product.kind !== kind || !product.active)
        throw new APIError('Choose an active product from the matching list.', 400)
    }
  }
}

export const KTLProfileDrafts: CollectionConfig = {
  slug: 'ktl-profile-drafts',
  admin: { group: 'KTL records', useAsTitle: 'id' },
  access: {
    create: ktlCreate,
    read: ktlProfileRead,
    update: ktlWrite,
    delete: async ({ req }) => (await currentKTLUser(req))?.role === 'admin',
  },
  fields: [
    {
      name: 'ktl',
      type: 'relationship',
      relationTo: 'ktls',
      required: true,
      unique: true,
      index: true,
    },
    {
      name: 'market',
      type: 'relationship',
      relationTo: 'ktl-markets',
      required: true,
      index: true,
      access: { create: () => false, update: () => false },
    },
    {
      name: 'editor',
      type: 'relationship',
      relationTo: 'users',
      required: true,
      access: { create: () => false, update: () => false },
    },
    { name: 'answers', type: 'array', fields: answerFields },
    ...productFields,
  ],
  hooks: {
    beforeChange: [
      async ({ data, originalDoc, operation, req }) => {
        if (!data) return data
        const ktl = await assertKTLAccess(req, operation === 'create' ? data.ktl : originalDoc?.ktl)
        const user = (await currentKTLUser(req))!
        if (
          operation === 'update' &&
          relationID(originalDoc?.editor) !== user.id &&
          user.role !== 'admin'
        )
          throw new APIError('Another user owns this draft.', 403)
        if (
          operation === 'update' &&
          data.ktl !== undefined &&
          relationID(data.ktl) !== relationID(originalDoc?.ktl)
        )
          throw new APIError('A draft cannot move to another KTL.', 400)
        data.ktl = ktl.id
        data.market = relationID(ktl.market)
        data.editor = operation === 'create' ? user.id : relationID(originalDoc?.editor)
        await validateProducts(req, data)
        return data
      },
    ],
    afterChange: [
      async ({ doc, req }) => {
        const ktlID = relationID(doc.ktl)!
        const ktl = await req.payload.findByID({
          collection: 'ktls',
          id: ktlID,
          depth: 0,
          overrideAccess: true,
          req,
        })
        if (!ktl.currentSubmission)
          await req.payload.update({
            collection: 'ktls',
            id: ktlID,
            data: { profileStatus: 'draft' },
            req,
            context: { ktlInternal: true },
            overrideAccess: true,
          })
        return doc
      },
      auditChange('profile-draft'),
    ],
    afterDelete: [
      async ({ doc, req }) => {
        const ktlID = relationID(doc.ktl)!
        const ktl = await req.payload.findByID({
          collection: 'ktls',
          id: ktlID,
          depth: 0,
          overrideAccess: true,
          req,
        })
        if (!ktl.currentSubmission)
          await req.payload.update({
            collection: 'ktls',
            id: ktlID,
            data: { profileStatus: 'not-started' },
            req,
            context: { ktlInternal: true },
            overrideAccess: true,
          })
        return doc
      },
    ],
  },
}

export const KTLSubmissions: CollectionConfig = {
  slug: 'ktl-submissions',
  admin: { group: 'KTL records', useAsTitle: 'id' },
  access: { create: ktlCreate, read: ktlProfileRead, update: () => false, delete: () => false },
  fields: [
    { name: 'ktl', type: 'relationship', relationTo: 'ktls', required: true, index: true },
    {
      name: 'market',
      type: 'relationship',
      relationTo: 'ktl-markets',
      required: true,
      index: true,
      access: { create: () => false, update: () => false },
    },
    {
      name: 'submittedBy',
      type: 'relationship',
      relationTo: 'users',
      required: true,
      access: { create: () => false, update: () => false },
    },
    {
      name: 'submittedAt',
      type: 'date',
      required: true,
      access: { create: () => false, update: () => false },
    },
    { name: 'answers', type: 'array', required: true, fields: answerFields },
    ...productFields,
    {
      name: 'result',
      type: 'json',
      required: true,
      access: { create: () => false, update: () => false },
    },
    {
      name: 'ruleVersion',
      type: 'number',
      required: true,
      access: { create: () => false, update: () => false },
    },
  ],
  hooks: {
    beforeChange: [
      async ({ data, operation, req }) => {
        if (operation === 'update' && req.context?.ktlMarketSync) return data
        if (operation !== 'create') throw new APIError('Profile submissions are immutable.', 403)
        if (!data) return data
        const ktl = await assertKTLAccess(req, data.ktl)
        const user = (await currentKTLUser(req))!
        const openDraft = await req.payload.find({
          collection: 'ktl-profile-drafts',
          where: { ktl: { equals: ktl.id } },
          limit: 1,
          depth: 0,
          overrideAccess: true,
          req,
        })
        if (
          openDraft.docs[0] &&
          relationID(openDraft.docs[0].editor) !== user.id &&
          user.role !== 'admin'
        )
          throw new APIError('Another user owns the open draft.', 403)
        const result = await scoreKTL(
          req,
          ktl,
          (data.answers ?? []) as { question: unknown; level: number }[],
        )
        await validateProducts(req, data)
        data.ktl = ktl.id
        data.market = relationID(ktl.market)
        data.submittedBy = user.id
        data.submittedAt = new Date().toISOString()
        data.answers = (data.answers as { question: unknown; level: number }[]).map((answer) => {
          const detail = result.breakdown.find(
            (item) => item.questionID === relationID(answer.question),
          )!
          return {
            question: relationID(answer.question),
            level: answer.level,
            questionCode: detail.code,
            questionTitle: detail.title,
            answerText: detail.answerText,
          }
        })
        data.result = result
        data.ruleVersion = result.ruleVersion
        return data
      },
    ],
    afterChange: [
      async ({ doc, req }) => {
        if (req.context?.ktlMarketSync) return doc
        await req.payload.update({
          collection: 'ktls',
          id: relationID(doc.ktl)!,
          data: {
            currentSubmission: doc.id,
            currentResult: doc.result,
            profileStatus: 'submitted',
          },
          req,
          context: { ktlInternal: true },
          overrideAccess: true,
        })
        const drafts = await req.payload.find({
          collection: 'ktl-profile-drafts',
          where: { ktl: { equals: relationID(doc.ktl)! } },
          limit: 1,
          depth: 0,
          overrideAccess: true,
          req,
        })
        if (drafts.docs[0])
          await req.payload.delete({
            collection: 'ktl-profile-drafts',
            id: drafts.docs[0].id,
            req,
            overrideAccess: true,
          })
        return doc
      },
      auditChange('profile-submission'),
    ],
    beforeDelete: [
      async ({ req }) => {
        if (!req.context?.ktlPurge) throw new APIError('Profile submissions are immutable.', 403)
      },
    ],
  },
}
