import { redirect } from 'next/navigation'

import { getCurrentUser, type AuthUser } from '@/data/queries/auth'

/**
 * Ensures the current request is an authenticated administrator.
 * Unauthenticated → /login. Non-admin user → /dashboard.
 */
export async function requireAdmin(): Promise<AuthUser> {
  const user = await getCurrentUser()
  if (!user) redirect('/login')
  if (user.role !== 'admin') redirect('/dashboard')
  return user
}
