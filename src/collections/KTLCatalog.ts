import { APIError, type CollectionConfig } from 'payload'
import { adminOnly, currentKTLUser, permittedMarketIDs } from '../access/ktl'
import { auditChange, auditDelete } from '../lib/ktl/audit'

export const Regions: CollectionConfig = {
  slug: 'ktl-regions',
  admin: { group: 'KTL setup', useAsTitle: 'name' },
  access: {
    create: adminOnly,
    read: async ({ req }) => Boolean(await currentKTLUser(req)),
    update: adminOnly,
    delete: adminOnly,
  },
  fields: [
    { name: 'name', type: 'text', required: true, unique: true },
    { name: 'active', type: 'checkbox', defaultValue: true, required: true },
  ],
  hooks: {
    afterChange: [auditChange('region')],
    afterDelete: [auditDelete('region')],
    beforeDelete: [
      async ({ id, req }) => {
        const [markets, users] = await Promise.all([
          req.payload.count({
            collection: 'ktl-markets',
            where: { region: { equals: id } },
            overrideAccess: true,
            req,
          }),
          req.payload.count({
            collection: 'users',
            where: { regions: { in: [id] } },
            overrideAccess: true,
            req,
          }),
        ])
        if (markets.totalDocs || users.totalDocs)
          throw new APIError('Deactivate a region in use.', 400)
      },
    ],
  },
}

export const Markets: CollectionConfig = {
  slug: 'ktl-markets',
  admin: { group: 'KTL setup', useAsTitle: 'name' },
  access: {
    create: adminOnly,
    read: async ({ req }) => {
      const allowed = await permittedMarketIDs(req)
      return allowed === true ? true : allowed.length ? { id: { in: allowed } } : false
    },
    update: adminOnly,
    delete: adminOnly,
  },
  fields: [
    { name: 'name', type: 'text', required: true, unique: true },
    {
      name: 'region',
      type: 'relationship',
      relationTo: 'ktl-regions',
      required: true,
      index: true,
    },
    { name: 'active', type: 'checkbox', defaultValue: true, required: true },
  ],
  hooks: {
    afterChange: [auditChange('market')],
    afterDelete: [auditDelete('market')],
    beforeDelete: [
      async ({ id, req }) => {
        const [ktls, users] = await Promise.all([
          req.payload.count({
            collection: 'ktls',
            where: { market: { equals: id } },
            overrideAccess: true,
            req,
          }),
          req.payload.count({
            collection: 'users',
            where: { markets: { in: [id] } },
            overrideAccess: true,
            req,
          }),
        ])
        if (ktls.totalDocs || users.totalDocs)
          throw new APIError('Deactivate a market in use.', 400)
      },
    ],
  },
}

export const ReferenceLists: CollectionConfig = {
  slug: 'ktl-reference-lists',
  admin: { group: 'KTL setup', useAsTitle: 'label' },
  access: {
    create: adminOnly,
    read: async ({ req }) => {
      const user = await currentKTLUser(req)
      return user?.role === 'admin' ? true : user ? { active: { equals: true } } : false
    },
    update: adminOnly,
    delete: adminOnly,
  },
  fields: [
    {
      name: 'kind',
      type: 'select',
      required: true,
      options: ['specialty', 'competitor', 'ax', 'cx', 'rx'],
    },
    { name: 'label', type: 'text', required: true },
    { name: 'active', type: 'checkbox', defaultValue: true, required: true },
  ],
  hooks: {
    afterChange: [auditChange('reference-list')],
    afterDelete: [auditDelete('reference-list')],
    beforeDelete: [async ({ id, req }) => {
      const [ktls, drafts, submissions] = await Promise.all([
        req.payload.count({ collection: 'ktls', where: { specialty: { equals: id } }, overrideAccess: true, req }),
        req.payload.count({ collection: 'ktl-profile-drafts', where: { or: [{ competitorProducts: { in: [id] } }, { axProducts: { in: [id] } }, { cxProducts: { in: [id] } }, { rxProducts: { in: [id] } }] }, overrideAccess: true, req }),
        req.payload.count({ collection: 'ktl-submissions', where: { or: [{ competitorProducts: { in: [id] } }, { axProducts: { in: [id] } }, { cxProducts: { in: [id] } }, { rxProducts: { in: [id] } }] }, overrideAccess: true, req }),
      ])
      if (ktls.totalDocs || drafts.totalDocs || submissions.totalDocs) throw new APIError('Deactivate this reference item; it is used by a KTL profile or submission history.', 400)
    }],
  },
}

export const KTLActivities: CollectionConfig = {
  slug: 'ktl-activities',
  admin: { group: 'KTL setup', useAsTitle: 'name' },
  access: { create: adminOnly, read: async ({ req }) => Boolean(await currentKTLUser(req)), update: adminOnly, delete: () => false },
  fields: [
    { name: 'name', type: 'text', required: true },
    { name: 'archetype', type: 'select', required: true, options: ['trainer', 'research', 'digital', 'strategy', 'marketing', 'business'] },
    { name: 'domain', type: 'select', required: true, options: ['gain', 'skin', 'both'] },
    { name: 'active', type: 'checkbox', defaultValue: true },
  ],
  hooks: { afterChange: [auditChange('activity')], afterDelete: [auditDelete('activity')] },
}

const archetypeKeys = ['trainer', 'research', 'digital', 'strategy', 'marketing', 'business'] as const
export const KTLArchetypes: CollectionConfig = {
  slug: 'ktl-archetypes',
  admin: { group: 'KTL setup', useAsTitle: 'label', defaultColumns: ['key', 'label', 'active'] },
  access: { create: adminOnly, read: async ({ req }) => Boolean(await currentKTLUser(req)), update: adminOnly, delete: () => false },
  fields: [
    { name: 'key', type: 'select', required: true, unique: true, options: [...archetypeKeys], access: { update: () => false }, admin: { readOnly: true, description: 'Fixed scoring key used by question mappings.' } },
    { name: 'label', type: 'text', required: true },
    { name: 'description', type: 'textarea', required: true },
    { name: 'active', type: 'checkbox', defaultValue: true },
  ],
  hooks: { afterChange: [auditChange('archetype')] },
}

export const KTLActions: CollectionConfig = {
  slug: 'ktl-actions',
  admin: { group: 'KTL setup', useAsTitle: 'label', defaultColumns: ['key', 'label', 'active'] },
  access: { create: adminOnly, read: async ({ req }) => Boolean(await currentKTLUser(req)), update: adminOnly, delete: () => false },
  fields: [
    { name: 'key', type: 'select', required: true, unique: true, options: ['activate', 'engage', 'develop', 'monitor'], access: { update: () => false }, admin: { readOnly: true, description: 'Fixed quadrant key; thresholds determine assignment.' } },
    { name: 'label', type: 'text', required: true },
    { name: 'description', type: 'textarea', required: true },
    { name: 'active', type: 'checkbox', defaultValue: true },
  ],
  hooks: { afterChange: [auditChange('action-copy')] },
}
