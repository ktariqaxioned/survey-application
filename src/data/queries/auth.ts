import { getPayloadClient } from '@/data/payload'
import { headers } from 'next/headers'
import { cache } from 'react'

import type { User } from '@/payload-types'

export type AuthUser = User & { collection: 'users' }

/**
 * Returns the authenticated Payload user for the current request, or null.
 * Cached per-request via React cache().
 */
export const getCurrentUser = cache(async (): Promise<AuthUser | null> => {
  const payload = await getPayloadClient()
  const { user } = await payload.auth({ headers: await headers() })
  if (!user || user.collection !== 'users' || user.active === false) return null
  return user as AuthUser
})
