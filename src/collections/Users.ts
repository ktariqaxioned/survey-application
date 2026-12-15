import {
  addDataAndFileToRequest,
  generatePayloadCookie,
  registerFirstUserOperation,
  type CollectionConfig,
} from 'payload'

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
      handler: async (req) => {
        await addDataAndFileToRequest(req)
        const collection = req.payload.collections.users
        const result = await registerFirstUserOperation({
          collection,
          req,
          data: {
            name: req.data?.name,
            email: req.data?.email,
            password: req.data?.password,
            role: 'admin',
          },
        })
        if (!result.token) {
          return Response.json({ message: 'Account created. Please sign in.' })
        }
        const cookie = generatePayloadCookie({
          collectionAuthConfig: collection.config.auth,
          cookiePrefix: req.payload.config.cookiePrefix,
          token: result.token,
        })
        return Response.json(result, { headers: { 'Set-Cookie': cookie } })
      },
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
