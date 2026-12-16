import type { CollectionConfig } from 'payload'
import { adminOnly, ktlUser } from '../access/ktl'
import { auditChange } from '../lib/ktl/audit'
import { rescoreAllKTLs } from '../lib/ktl/rescore'

const minimum = (name: string) => ({ name, type: 'number' as const, min: 0, max: 4 })

export const KTLQuestions: CollectionConfig = {
  slug: 'ktl-questions',
  admin: {
    group: 'KTL scoring',
    useAsTitle: 'title',
    defaultColumns: ['code', 'title', 'domain', 'scoreGroup', 'archetype', 'active'],
  },
  access: {
    create: adminOnly,
    read: ({ req }) =>
      ktlUser(req)?.role === 'admin' ? true : ktlUser(req) ? { active: { equals: true } } : false,
    update: adminOnly,
    delete: adminOnly,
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
      defaultValue: 'both',
      options: ['gain', 'skin', 'both'],
    },
    { name: 'required', type: 'checkbox', defaultValue: true },
    { name: 'active', type: 'checkbox', defaultValue: true },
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
      access: { read: ({ req }) => ktlUser(req)?.role === 'admin' },
    },
    {
      name: 'archetype',
      type: 'select',
      required: true,
      options: ['trainer', 'research', 'digital', 'strategy', 'marketing', 'business'],
      access: { read: ({ req }) => ktlUser(req)?.role === 'admin' },
    },
    {
      name: 'reverseScored',
      type: 'checkbox',
      defaultValue: false,
      access: { read: ({ req }) => ktlUser(req)?.role === 'admin' },
    },
    {
      name: 'minimums',
      type: 'group',
      fields: [minimum('lt'), minimum('lmt'), minimum('apex'), minimum('edge')],
      access: { read: ({ req }) => ktlUser(req)?.role === 'admin' },
    },
  ],
  hooks: {
    afterChange: [
      auditChange('question'),
      async ({ doc, previousDoc, operation, req }) => {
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
