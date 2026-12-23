import { redirect } from 'next/navigation'

import { getCurrentUser, type AuthUser } from '@/data/queries/auth'

/** Ensures the current request is authenticated. */
export async function requireUser(): Promise<AuthUser> {
  const user = await getCurrentUser()
  if (!user) redirect('/login')
  return user
}
