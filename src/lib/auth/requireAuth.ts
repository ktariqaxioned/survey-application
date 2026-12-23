import { redirect } from 'next/navigation'

import { getCurrentUser, type AuthUser } from '@/data/queries/auth'

/**
 * Ensures any authenticated user (admin or user). Unauthenticated → /login.
 */
export async function requireAuth(): Promise<AuthUser> {
  const user = await getCurrentUser()
  if (!user) redirect('/login')
  return user
}
