import type { CollectionConfig } from 'payload'
import { adminOnly } from '../access/ktl'
import { auditChange } from '../lib/ktl/audit'
import { rescoreAllKTLs } from '../lib/ktl/rescore'

export const KTLScoringRules: CollectionConfig = {
  slug: 'ktl-scoring-rules',
  admin: { group: 'KTL scoring', useAsTitle: 'label' },
  access: { create: adminOnly, read: adminOnly, update: () => false, delete: () => false },
  fields: [
    { name: 'label', type: 'text', required: true },
    { name: 'version', type: 'number', required: true, unique: true, index: true },
    { name: 'influenceThreshold', type: 'number', required: true, min: 0 },
    { name: 'advocacyThreshold', type: 'number', required: true, min: 0 },
    {
      name: 'readinessNextStage',
      type: 'group',
      fields: [
        { name: 'lt', type: 'number', required: true, min: 0 },
        { name: 'lmt', type: 'number', required: true, min: 0 },
        { name: 'apex', type: 'number', required: true, min: 0 },
      ],
    },
    { name: 'notes', type: 'textarea' },
  ],
  hooks: {
    afterChange: [
      auditChange('scoring-rule'),
      async ({ doc, req }) => {
        await rescoreAllKTLs(req)
        return doc
      },
    ],
  },
}
