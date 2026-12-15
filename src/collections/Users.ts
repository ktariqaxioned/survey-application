import type { CollectionConfig } from 'payload'

import { adminOrSelf, isAdmin } from '../access/accounts'

export const Users: CollectionConfig = {
  slug: 'users',
  access: {
    admin: isAdmin,
    create: () => true,
    delete: isAdmin,
    read: adminOrSelf,
    unlock: isAdmin,
    update: adminOrSelf,
  },
  admin: {
    useAsTitle: 'email',
  },
  auth: true,
  endpoints: [
    {
      path: '/first-register',
      method: 'post',
      // Payload's default handler bypasses field access when it creates the first account.
      handler: () =>
        Response.json({ message: 'Use the local admin bootstrap command.' }, { status: 403 }),
    },
  ],
  fields: [
    {
      name: 'name',
      type: 'text',
      hasMany: false,
      validate: (value, { operation }) => {
        if (operation !== 'create' && value == null) return true
        return (typeof value === 'string' && value.trim().length > 0) || 'Enter a name.'
      },
    },
    {
      name: 'role',
      type: 'select',
      required: true,
      defaultValue: 'user',
      options: ['user', 'admin'],
      access: {
        create: isAdmin,
        update: isAdmin,
      },
    },
  ],
}
