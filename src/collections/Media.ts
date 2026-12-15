import type { CollectionConfig } from 'payload'

import { adminOrOwner, isAdmin, isAuthenticated } from '../access/accounts'

export const Media: CollectionConfig = {
  slug: 'media',
  access: {
    create: isAuthenticated,
    delete: adminOrOwner,
    read: adminOrOwner,
    update: adminOrOwner,
  },
  fields: [
    {
      name: 'alt',
      type: 'text',
      required: true,
    },
    {
      name: 'owner',
      type: 'relationship',
      relationTo: 'users',
      index: true,
      defaultValue: ({ user }) => user?.id,
      access: {
        create: isAdmin,
        update: isAdmin,
      },
    },
  ],
  upload: true,
}
