import { redirect } from 'next/navigation'

import { getCurrentUser, type AuthUser } from './getCurrentUser'

/**
 * Ensures the current request is an authenticated normal user.
 * Unauthenticated → /login. Admin → /manage.
 */
export async function requireUser(): Promise<AuthUser> {
  const user = await getCurrentUser()
  if (!user) redirect('/login')
  if (user.role === 'admin') redirect('/manage')
  return user
}
