import { APIError, type CollectionConfig } from 'payload'
import {
  adminOnly,
  assertMarketAccess,
  ktlCreate,
  ktlRecordRead,
  currentKTLUser,
  ktlWrite,
  relationID,
} from '../access/ktl'
import { auditChange } from '../lib/ktl/audit'
import { rescoreKTL } from '../lib/ktl/rescore'

export const KTLs: CollectionConfig = {
  slug: 'ktls',
  admin: {
    group: 'KTL records',
    useAsTitle: 'name',
    defaultColumns: ['name', 'market', 'domain', 'tier', 'profileStatus'],
  },
  access: { create: ktlCreate, read: ktlRecordRead, update: ktlWrite, delete: adminOnly },
  fields: [
    { name: 'name', type: 'text', required: true, index: true },
    { name: 'specialty', type: 'relationship', relationTo: 'ktl-reference-lists', required: true },
    {
      name: 'market',
      type: 'relationship',
      relationTo: 'ktl-markets',
      required: true,
      index: true,
    },
    { name: 'institution', type: 'text', required: true },
    { name: 'domain', type: 'select', required: true, options: ['gain', 'skin', 'both'] },
    {
      name: 'tier',
      type: 'select',
      required: true,
      options: ['lt', 'lmt', 'ascent', 'apex', 'edge'],
    },
    { name: 'dateOfProfiling', type: 'date', required: true },
    {
      name: 'archived',
      type: 'checkbox',
      defaultValue: false,
      access: {
        create: async ({ req }) => (await currentKTLUser(req))?.role === 'admin',
        update: async ({ req }) => (await currentKTLUser(req))?.role === 'admin',
      },
    },
    {
      name: 'profileStatus',
      type: 'select',
      required: true,
      defaultValue: 'not-started',
      options: ['not-started', 'draft', 'submitted', 'needs-update'],
      access: { create: () => false, update: () => false },
    },
    {
      name: 'currentSubmission',
      type: 'relationship',
      relationTo: 'ktl-submissions',
      access: { create: () => false, update: () => false },
    },
    { name: 'currentResult', type: 'json', access: { create: () => false, update: () => false } },
    {
      name: 'createdBy',
      type: 'relationship',
      relationTo: 'users',
      access: { create: () => false, update: () => false },
    },
    {
      name: 'updatedBy',
      type: 'relationship',
      relationTo: 'users',
      access: { create: () => false, update: () => false },
    },
  ],
  hooks: {
    beforeChange: [
      async ({ data, originalDoc, operation, req }) => {
        if (!data) return data
        const internal = Boolean(req.context?.ktlInternal)
        if (!internal) {
          const user = await currentKTLUser(req)
          if (!user) throw new APIError('KTL access required.', 403)
          const market = operation === 'create' ? data.market : originalDoc?.market
          await assertMarketAccess(req, market)
          if (operation === 'create' || data.specialty !== undefined) {
            const specialtyID = relationID(data.specialty)
            if (!specialtyID) throw new APIError('Choose a specialty.', 400)
            const specialty = await req.payload.findByID({
              collection: 'ktl-reference-lists',
              id: specialtyID,
              depth: 0,
              overrideAccess: true,
              req,
            })
            if (specialty.kind !== 'specialty' || !specialty.active)
              throw new APIError('Choose an active specialty.', 400)
          }
          if (operation === 'create') {
            const selected = await req.payload.findByID({
              collection: 'ktl-markets',
              id: relationID(data.market)!,
              depth: 0,
              overrideAccess: true,
              req,
            })
            if (!selected.active) throw new APIError('This market is inactive.', 400)
            data.profileStatus = 'not-started'
            data.currentSubmission = null
            data.currentResult = null
            data.createdBy = user.id
          } else {
            if (originalDoc?.archived && user.role !== 'admin')
              throw new APIError('This KTL is archived.', 403)
            if (
              data.market !== undefined &&
              relationID(data.market) !== relationID(originalDoc?.market) &&
              user.role !== 'admin'
            )
              throw new APIError('Only an Admin can change a KTL market.', 403)
            if (data.market !== undefined) await assertMarketAccess(req, data.market)
            data.profileStatus = originalDoc?.profileStatus
            data.currentSubmission = originalDoc?.currentSubmission
            data.currentResult = originalDoc?.currentResult
            data.createdBy = originalDoc?.createdBy
            if (user.role !== 'admin') data.archived = originalDoc?.archived
          }
          data.updatedBy = user.id
        }
        if (
          (data.domain ?? originalDoc?.domain) === 'skin' &&
          (data.tier ?? originalDoc?.tier) === 'ascent'
        )
          throw new APIError('SKIN KTLs cannot be ASCENT.', 400)
        return data
      },
    ],
    afterChange: [
      auditChange('ktl'),
      async ({ doc, previousDoc, operation, req }) => {
        if (!req.context?.ktlInternal && operation === 'update') {
          if (relationID(doc.market) !== relationID(previousDoc?.market)) {
            const drafts = await req.payload.find({
              collection: 'ktl-profile-drafts',
              where: { ktl: { equals: doc.id } },
              pagination: false,
              depth: 0,
              overrideAccess: true,
              req,
            })
            for (const draft of drafts.docs)
              await req.payload.update({
                collection: 'ktl-profile-drafts',
                id: draft.id,
                data: { market: relationID(doc.market) },
                context: { ktlMarketSync: true, skipKTLAudit: true },
                overrideAccess: true,
                req,
              })
            const submissions = await req.payload.find({
              collection: 'ktl-submissions',
              where: { ktl: { equals: doc.id } },
              pagination: false,
              depth: 0,
              overrideAccess: true,
              req,
            })
            for (const submission of submissions.docs)
              await req.payload.update({
                collection: 'ktl-submissions',
                id: submission.id,
                data: { market: relationID(doc.market) },
                context: { ktlMarketSync: true, skipKTLAudit: true },
                overrideAccess: true,
                req,
              })
          }
          if (doc.domain !== previousDoc?.domain || doc.tier !== previousDoc?.tier)
            await rescoreKTL(req, doc.id)
        }
        return doc
      },
    ],
  },
}
