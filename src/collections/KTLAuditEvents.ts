import type { CollectionConfig } from 'payload'
import { APIError } from 'payload'
import { adminOnly } from '../access/ktl'

export const KTLAuditEvents: CollectionConfig = {
  slug: 'ktl-audit-events',
  admin: {
    group: 'KTL governance',
    useAsTitle: 'type',
    defaultColumns: ['occurredAt', 'actor', 'ktl', 'type', 'operation', 'recordId'],
  },
  access: { create: () => false, read: adminOnly, update: () => false, delete: () => false },
  fields: [
    { name: 'type', type: 'text', required: true, index: true, admin: { position: 'sidebar' } },
    { name: 'operation', type: 'text', required: true, index: true, admin: { position: 'sidebar' } },
    { name: 'recordId', type: 'text', required: true, index: true },
    { name: 'actor', type: 'relationship', relationTo: 'users', index: true, admin: { position: 'sidebar' } },
    { name: 'ktl', type: 'relationship', relationTo: 'ktls', index: true, admin: { position: 'sidebar' } },
    { name: 'before', type: 'json' },
    { name: 'after', type: 'json' },
    { name: 'occurredAt', type: 'date', required: true, index: true, admin: { position: 'sidebar' } },
  ],
  hooks: {
    beforeChange: [
      async ({ operation }) => {
        if (operation !== 'create') throw new APIError('Audit events are immutable.', 403)
      },
    ],
    beforeDelete: [
      async () => {
        throw new APIError('Audit events cannot be deleted.', 403)
      },
    ],
  },
  timestamps: false,
}
