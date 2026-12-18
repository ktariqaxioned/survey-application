import {
  APIError,
  type CollectionBeforeChangeHook,
  type CollectionBeforeDeleteHook,
  type CollectionConfig,
  type FieldAccess,
  type PayloadRequest,
  type Access,
} from 'payload'

import { adminOnly, relationID } from '../access/ktl'
import { auditChange } from '../lib/ktl/audit'

type RoleContext = {
  allowAdminRole?: boolean
}

const getLiveUser = async (req: PayloadRequest) => {
  if (!req.user?.id) return undefined
  try { return await req.payload.findByID({ collection: 'users', id: req.user.id, depth: 0, overrideAccess: true, req }) }
  catch { return undefined }
}
const isLiveAdmin = async ({ req }: { req: PayloadRequest }) => {
  const live = await getLiveUser(req)
  return live?.role === 'admin' && live.active !== false
}
const liveAdminOrSelf: Access = async ({ req }) => {
  const live = await getLiveUser(req)
  if (!live || live.active === false) return false
  if (live.role === 'admin') return true
  return { id: { equals: live.id } }
}

async function allowAdminRoleAssignment(req: PayloadRequest): Promise<boolean> {
  if (Boolean((req.context as RoleContext | undefined)?.allowAdminRole)) return true
  if (!req.user?.id) return false
  try {
    const live = await req.payload.findByID({ collection: 'users', id: req.user.id, depth: 0, overrideAccess: true, req })
    return live.role === 'admin' && live.active !== false
  } catch { return false }
}

const canAssignRole: FieldAccess = async ({ req }) => allowAdminRoleAssignment(req)

const enforceRoleAndLastAdmin: CollectionBeforeChangeHook = async ({
  data,
  operation,
  originalDoc,
  req,
}) => {
  if (!data) return data

  // Never trust client-submitted roles unless the requester is an admin
  // or a trusted server path set req.context.allowAdminRole (bootstrap).
  if (!(await allowAdminRoleAssignment(req))) {
    if (operation === 'create') {
      data.role = 'user'
    } else if (operation === 'update' && 'role' in data) {
      data.role = originalDoc?.role ?? 'user'
    }
  }

  const role = data.role ?? originalDoc?.role ?? 'user'
  const relationIDs = (value: unknown): number[] => Array.isArray(value) ? value.map(relationID).filter((id): id is number => id !== undefined) : []
  const selectedMarkets = data.markets ?? originalDoc?.markets
  const selectedRegions = data.regions ?? originalDoc?.regions
  if (role === 'country' && selectedMarkets) {
    const marketIDs = relationIDs(selectedMarkets)
    const matches = await req.payload.find({ collection: 'ktl-markets', where: { id: { in: marketIDs } }, pagination: false, depth: 0, overrideAccess: true, req })
    if (matches.docs.length !== marketIDs.length || matches.docs.some((market) => !market.active)) throw new APIError('Country assignments must use active markets.', 400)
  }
  if (role === 'regional' && selectedRegions) {
    const regionIDs = relationIDs(selectedRegions)
    const matches = await req.payload.find({ collection: 'ktl-regions', where: { id: { in: regionIDs } }, pagination: false, depth: 0, overrideAccess: true, req })
    if (matches.docs.length !== regionIDs.length || matches.docs.some((region) => !region.active)) throw new APIError('Regional assignments must use active regions.', 400)
  }
  if (role === 'country') data.regions = []
  else if (role === 'regional') data.markets = []
  else { data.markets = []; data.regions = [] }
  if (role === 'country' && !(data.markets ?? originalDoc?.markets)?.length) {
    throw new APIError('Country users need at least one market.', 400)
  }
  if (role === 'regional' && !(data.regions ?? originalDoc?.regions)?.length) {
    throw new APIError('Regional users need at least one region.', 400)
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
      where: { and: [{ role: { equals: 'admin' } }, { active: { equals: true } }] },
    })
    if (totalDocs <= 1) {
      throw new APIError('Cannot demote the last active administrator.', 400)
    }
  }

  if (operation === 'update' && originalDoc?.role === 'admin' && data.active === false) {
    const { totalDocs } = await req.payload.count({
      collection: 'users',
      where: { and: [{ role: { equals: 'admin' } }, { active: { equals: true } }] },
      overrideAccess: true,
      req,
    })
    if (totalDocs <= 1) throw new APIError('Cannot deactivate the last active administrator.', 400)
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

  if (user.active !== false) {
    const { totalDocs } = await req.payload.count({
      collection: 'users',
      where: { and: [{ role: { equals: 'admin' } }, { active: { equals: true } }] },
    })
    if (totalDocs <= 1) throw new APIError('Cannot delete the last active administrator.', 400)
  }

}

export const Users: CollectionConfig = {
  slug: 'users',
  access: {
    admin: isLiveAdmin,
    create: () => true,
    delete: adminOnly,
    read: liveAdminOrSelf,
    unlock: adminOnly,
    update: liveAdminOrSelf,
  },
  admin: {
    useAsTitle: 'email',
    group: 'KTL governance',
    defaultColumns: ['name', 'email', 'role', 'markets', 'regions', 'active', 'microsoftId', 'lastSignInAt'],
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
        Response.json({ message: 'Use the local admin bootstrap command.' }, { status: 403 }),
    },
  ],
  fields: [
    {
      name: 'name',
      type: 'text',
      required: true,
    },
    {
      name: 'microsoftId',
      type: 'text',
      unique: true,
      index: true,
      admin: {
        readOnly: true,
        position: 'sidebar',
        description: 'Microsoft Entra object ID. Set when this person signs in with Microsoft.',
      },
      access: {
        create: () => false,
        update: () => false,
      },
    },
    {
      name: 'role',
      type: 'select',
      required: true,
      defaultValue: 'user',
      options: [
        { label: 'User', value: 'user' },
        { label: 'Country user', value: 'country' },
        { label: 'Regional user', value: 'regional' },
        { label: 'Global user', value: 'global' },
        { label: 'Admin', value: 'admin' },
      ],
      saveToJWT: true,
      access: {
        create: canAssignRole,
        update: isLiveAdmin,
      },
    },
    {
      name: 'markets',
      type: 'relationship',
      relationTo: 'ktl-markets',
      hasMany: true,
      access: { create: canAssignRole, update: canAssignRole },
    },
    {
      name: 'regions',
      type: 'relationship',
      relationTo: 'ktl-regions',
      hasMany: true,
      access: { create: canAssignRole, update: canAssignRole },
    },
    {
      name: 'active',
      type: 'checkbox',
      defaultValue: true,
      access: { create: canAssignRole, update: canAssignRole },
    },
    { name: 'lastSignInAt', type: 'date', access: { create: () => false, update: () => false } },
  ],
  hooks: {
    beforeChange: [enforceRoleAndLastAdmin],
    beforeDelete: [preventLastAdminDelete],
    afterChange: [auditChange('user')],
    beforeLogin: [
      ({ user }) => {
        if (user.active === false) throw new APIError('This account is inactive.', 403)
      },
    ],
    afterLogin: [
      async ({ user, req }) => {
        await req.payload.update({
          collection: 'users',
          id: user.id,
          data: { lastSignInAt: new Date().toISOString() },
          req,
          overrideAccess: true,
        })
      },
    ],
  },
}
