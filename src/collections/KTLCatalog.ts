import { APIError, type CollectionConfig } from 'payload'
import { adminOnly, ktlUser, permittedMarketIDs } from '../access/ktl'
import { auditChange, auditDelete } from '../lib/ktl/audit'

export const Regions: CollectionConfig = {
  slug: 'ktl-regions',
  admin: { group: 'KTL setup', useAsTitle: 'name' },
  access: {
    create: adminOnly,
    read: ({ req }) => Boolean(ktlUser(req)),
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
    read: ({ req }) =>
      ktlUser(req)?.role === 'admin' ? true : ktlUser(req) ? { active: { equals: true } } : false,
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
  },
}

export const KTLActivities: CollectionConfig = {
  slug: 'ktl-activities',
  admin: { group: 'KTL setup', useAsTitle: 'name' },
  access: { create: adminOnly, read: ({ req }) => Boolean(ktlUser(req)), update: adminOnly, delete: adminOnly },
  fields: [
    { name: 'name', type: 'text', required: true },
    { name: 'archetype', type: 'select', required: true, options: ['trainer', 'research', 'digital', 'strategy', 'marketing', 'business'] },
    { name: 'domain', type: 'select', required: true, options: ['gain', 'skin', 'both'] },
    { name: 'active', type: 'checkbox', defaultValue: true },
  ],
  hooks: { afterChange: [auditChange('activity')], afterDelete: [auditDelete('activity')] },
}
