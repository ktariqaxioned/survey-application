import type { CollectionConfig } from 'payload'
import { adminOnly, currentKTLUser } from '../access/ktl'
import { auditChange } from '../lib/ktl/audit'
import { rescoreAllKTLs } from '../lib/ktl/rescore'

const minimum = (name: string) => ({ name, type: 'number' as const, min: 0, max: 4, validate: (value: unknown) => value == null || (typeof value === 'number' && Number.isInteger(value)) || 'Minimum must be a whole number from 0 to 4, or blank for N/A.' })

export const KTLQuestions: CollectionConfig = {
  slug: 'ktl-questions',
  admin: {
    group: 'KTL scoring',
    useAsTitle: 'title',
    defaultColumns: ['code', 'title', 'domain', 'scoreGroup', 'archetype', 'active'],
  },
  access: {
    create: () => false,
    read: async ({ req }) => {
      const user = await currentKTLUser(req)
      return user?.role === 'admin' ? true : user ? { active: { equals: true } } : false
    },
    update: adminOnly,
    delete: () => false,
  },
  fields: [
    { name: 'code', type: 'text', required: true, unique: true, index: true },
    { name: 'title', type: 'text', required: true },
    { name: 'description', type: 'textarea' },
    { name: 'helpText', type: 'textarea' },
    { name: 'section', type: 'text', required: true },
    { name: 'order', type: 'number', required: true },
    {
      name: 'domain',
      type: 'select',
      required: true,
      admin: { readOnly: true },
      access: { create: () => false, update: () => false },
      defaultValue: 'both',
      options: ['gain', 'skin', 'both'],
    },
    { name: 'required', type: 'checkbox', defaultValue: true, admin: { readOnly: true }, access: { create: () => false, update: () => false } },
    { name: 'active', type: 'checkbox', defaultValue: true, admin: { readOnly: true }, access: { create: () => false, update: () => false } },
    {
      name: 'answerLevels',
      type: 'group',
      fields: [
        { name: 'level0', type: 'textarea', required: true },
        { name: 'level1', type: 'textarea', required: true },
        { name: 'level2', type: 'textarea', required: true },
        { name: 'level3', type: 'textarea', required: true },
        { name: 'level4', type: 'textarea', required: true },
      ],
    },
    {
      name: 'scoreGroup',
      type: 'select',
      required: true,
      options: ['influence', 'advocacy', 'readiness'],
      access: { read: async ({ req }) => (await currentKTLUser(req))?.role === 'admin', create: () => false, update: () => false },
      admin: { readOnly: true },
    },
    {
      name: 'archetype',
      type: 'select',
      required: true,
      options: ['trainer', 'research', 'digital', 'strategy', 'marketing', 'business'],
      access: { read: async ({ req }) => (await currentKTLUser(req))?.role === 'admin', create: () => false, update: () => false },
      admin: { readOnly: true },
    },
    {
      name: 'reverseScored',
      type: 'checkbox',
      defaultValue: false,
      access: { read: async ({ req }) => (await currentKTLUser(req))?.role === 'admin', create: () => false, update: () => false },
      admin: { readOnly: true },
    },
    {
      name: 'minimums',
      type: 'group',
      fields: [minimum('lt'), minimum('lmt'), minimum('apex'), minimum('edge')],
      access: { read: async ({ req }) => (await currentKTLUser(req))?.role === 'admin', create: () => false, update: () => false },
      admin: { readOnly: true },
    },
  ],
  hooks: {
    afterChange: [
      auditChange('question'),
      async ({ doc, previousDoc, operation, req }) => {
        if (req.context?.ktlScoringSync) return doc
        const scoringState = (value: Record<string, unknown> | undefined) =>
          value &&
          JSON.stringify({
            domain: value.domain,
            required: value.required,
            active: value.active,
            scoreGroup: value.scoreGroup,
            archetype: value.archetype,
            reverseScored: value.reverseScored,
            minimums: value.minimums,
          })
        if (operation === 'create' || scoringState(doc) !== scoringState(previousDoc)) {
          const latest = await req.payload.find({
            collection: 'ktl-scoring-rules',
            sort: '-version',
            limit: 1,
            depth: 0,
            overrideAccess: true,
            req,
          })
          const rule = latest.docs[0]
          if (rule) {
            await req.payload.create({
              collection: 'ktl-scoring-rules',
              data: {
                label: `Question change v${rule.version + 1}`,
                version: rule.version + 1,
                influenceThreshold: rule.influenceThreshold,
                advocacyThreshold: rule.advocacyThreshold,
                readinessNextStage: rule.readinessNextStage,
                notes: `Question ${doc.code} scoring settings changed.`,
              },
              req,
              overrideAccess: true,
            })
            return doc
          }
        }
        await rescoreAllKTLs(req)
        return doc
      },
    ],
  },
}
