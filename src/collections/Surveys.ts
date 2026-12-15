import type { Access, CollectionConfig, Where } from 'payload'

import { isAdmin } from '../access/accounts'

const canReadSurvey: Access = ({ req }) => {
  if (isAdmin({ req })) return true
  if (req.user?.role !== 'user') return false

  const now = new Date().toISOString()
  const publishedAndOpen: Where = {
    and: [
      { status: { equals: 'published' } },
      { startsAt: { less_than_equal: now } },
      { endsAt: { greater_than_equal: now } },
    ],
  }

  return publishedAndOpen
}

export const Surveys: CollectionConfig = {
  slug: 'surveys',
  admin: {
    useAsTitle: 'title',
    defaultColumns: ['title', 'status', 'startsAt', 'endsAt', 'allowDuplicateSubmissions'],
    group: 'Surveys',
    components: {
      listMenuItems: ['@/components/SurveyAdminTools#SurveyAdminTools'],
    },
  },
  access: {
    admin: isAdmin,
    create: isAdmin,
    read: canReadSurvey,
    update: isAdmin,
    delete: isAdmin,
  },
  fields: [
    { name: 'title', type: 'text', required: true, index: true },
    { name: 'description', type: 'textarea' },
    {
      name: 'questions',
      type: 'array',
      minRows: 1,
      fields: [
        { name: 'prompt', type: 'text', required: true },
        {
          name: 'type',
          type: 'select',
          required: true,
          defaultValue: 'text',
          options: [
            { label: 'Short answer', value: 'text' },
            { label: 'Long answer', value: 'textarea' },
            { label: 'Single choice', value: 'select' },
            { label: 'Multiple choice', value: 'multiselect' },
          ],
        },
        {
          name: 'options',
          type: 'array',
          admin: {
            condition: (_, siblingData) => ['select', 'multiselect'].includes(siblingData?.type),
          },
          fields: [{ name: 'label', type: 'text', required: true }],
        },
        { name: 'required', type: 'checkbox', defaultValue: false },
      ],
    },
    {
      name: 'status',
      type: 'select',
      required: true,
      defaultValue: 'draft',
      options: [
        { label: 'Draft', value: 'draft' },
        { label: 'Published', value: 'published' },
        { label: 'Closed', value: 'closed' },
      ],
      index: true,
    },
    { name: 'startsAt', type: 'date', required: true, index: true },
    { name: 'endsAt', type: 'date', required: true, index: true },
    {
      name: 'creator',
      type: 'relationship',
      relationTo: 'users',
      required: true,
      defaultValue: ({ user }) => user?.id,
      admin: { position: 'sidebar' },
      access: {
        create: isAdmin,
        update: isAdmin,
      },
    },
    {
      name: 'allowDuplicateSubmissions',
      type: 'checkbox',
      defaultValue: false,
    },
  ],
}
