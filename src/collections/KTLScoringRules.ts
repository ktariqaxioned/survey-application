import type { CollectionConfig } from 'payload'

const wholeNumber = (max: number, message: string) => (value: unknown) =>
  value == null || (typeof value === 'number' && Number.isInteger(value) && value <= max) || message
import { adminOnly } from '../access/ktl'
import { auditChange } from '../lib/ktl/audit'
import { rescoreAllKTLs } from '../lib/ktl/rescore'

export const KTLScoringRules: CollectionConfig = {
  slug: 'ktl-scoring-rules',
  admin: { group: 'KTL scoring', useAsTitle: 'label' },
  access: { create: () => false, read: adminOnly, update: () => false, delete: () => false },
  fields: [
    { name: 'label', type: 'text', required: true },
    {
      name: 'version',
      type: 'number',
      required: true,
      unique: true,
      index: true,
      admin: { readOnly: true },
    },
    {
      name: 'influenceThreshold',
      type: 'number',
      required: true,
      min: 0,
      validate: wholeNumber(24, 'Use a whole number from 0 to 24 (maximum Influence is 24).'),
    },
    {
      name: 'advocacyThreshold',
      type: 'number',
      required: true,
      min: 0,
      validate: wholeNumber(20, 'Use a whole number from 0 to 20 (maximum Advocacy is 20).'),
    },
    {
      name: 'readinessNextStage',
      type: 'group',
      fields: [
        {
          name: 'lt',
          type: 'number',
          required: true,
          min: 0,
          max: 76,
          validate: wholeNumber(76, 'Use a whole number from 0 to 76.'),
        },
        {
          name: 'lmt',
          type: 'number',
          required: true,
          min: 0,
          max: 76,
          validate: wholeNumber(76, 'Use a whole number from 0 to 76.'),
        },
        {
          name: 'apex',
          type: 'number',
          required: true,
          min: 0,
          max: 76,
          validate: wholeNumber(76, 'Use a whole number from 0 to 76.'),
        },
      ],
    },
    { name: 'questionScoring', type: 'json', admin: { hidden: true } },
    { name: 'provisional', type: 'checkbox', defaultValue: true, admin: { readOnly: true } },
    { name: 'restoredFrom', type: 'number', admin: { readOnly: true } },
    { name: 'notes', type: 'textarea' },
  ],
  hooks: {
    beforeValidate: [
      async ({ data, operation, req }) => {
        if (!data || operation !== 'create') return data
        const latest = await req.payload.find({
          collection: 'ktl-scoring-rules',
          sort: '-version',
          limit: 1,
          depth: 0,
          overrideAccess: true,
          req,
        })
        data.version = (latest.docs[0]?.version ?? 0) + 1
        if (!data.questionScoring) {
          const questions = await req.payload.find({
            collection: 'ktl-questions',
            pagination: false,
            depth: 0,
            overrideAccess: true,
            req,
          })
          data.questionScoring = questions.docs.map((q) => ({
            questionID: q.id,
            active: q.active,
            required: q.required,
            domain: q.domain,
            scoreGroup: q.scoreGroup,
            archetype: q.archetype,
            reverseScored: q.reverseScored,
            minimums: q.minimums,
          }))
        }
        return data
      },
    ],
    afterChange: [
      auditChange('scoring-rule'),
      async ({ doc, req }) => {
        await rescoreAllKTLs(req)
        return doc
      },
    ],
  },
}
