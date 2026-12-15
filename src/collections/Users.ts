import {
  APIError,
  type CollectionBeforeChangeHook,
  type CollectionBeforeDeleteHook,
  type CollectionConfig,
  type FieldAccess,
  type PayloadRequest,
} from 'payload'

import { adminOrSelf, isAdmin } from '../access/accounts'

type RoleContext = {
  allowAdminRole?: boolean
}

function allowAdminRoleAssignment(req: PayloadRequest): boolean {
  return isAdmin({ req }) || Boolean((req.context as RoleContext | undefined)?.allowAdminRole)
}

const canAssignRole: FieldAccess = ({ req }) => allowAdminRoleAssignment(req)

const enforceRoleAndLastAdmin: CollectionBeforeChangeHook = async ({
  data,
  operation,
  originalDoc,
  req,
}) => {
  if (!data) return data

  // Never trust client-submitted roles unless the requester is an admin
  // or a trusted server path set req.context.allowAdminRole (bootstrap).
  if (!allowAdminRoleAssignment(req)) {
    if (operation === 'create') {
      data.role = 'user'
    } else if (operation === 'update' && 'role' in data) {
      data.role = originalDoc?.role ?? 'user'
    }
  }

  // Prevent demoting the last administrator.
  if (
    operation === 'update' &&
    originalDoc?.role === 'admin' &&
    data.role != null &&
    data.role !== 'admin'
  ) {
    const { totalDocs } = await req.payload.count({
      collection: 'users',
      where: { role: { equals: 'admin' } },
    })
    if (totalDocs <= 1) {
      throw new APIError('Cannot demote the last administrator.', 400)
    }
  }

  return data
}

const preventLastAdminDelete: CollectionBeforeDeleteHook = async ({ id, req }) => {
  const user = await req.payload.findByID({
    collection: 'users',
    id,
    depth: 0,
    overrideAccess: true,
  })

  if (user?.role !== 'admin') return

  const { totalDocs } = await req.payload.count({
    collection: 'users',
    where: { role: { equals: 'admin' } },
  })

  if (totalDocs <= 1) {
    throw new APIError('Cannot delete the last administrator.', 400)
  }
}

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
    defaultColumns: ['name', 'email', 'role', 'createdAt'],
  },
  auth: {
    cookies: {
      sameSite: 'Lax',
      secure: process.env.NODE_ENV === 'production',
    },
  },
  endpoints: [
    {
      path: '/first-register',
      method: 'post',
      handler: async () =>
        Response.json(
          { message: 'Use the local admin bootstrap command.' },
          { status: 403 },
        ),
    },
  ],
  fields: [
    {
      name: 'name',
      type: 'text',
      required: true,
    },
    {
      name: 'role',
      type: 'select',
      required: true,
      defaultValue: 'user',
      options: [
        { label: 'User', value: 'user' },
        { label: 'Admin', value: 'admin' },
      ],
      saveToJWT: true,
      access: {
        create: canAssignRole,
        update: ({ req }) => isAdmin({ req }),
      },
    },
  ],
  hooks: {
    beforeChange: [enforceRoleAndLastAdmin],
    beforeDelete: [preventLastAdminDelete],
  },
}
