import { redirect } from 'next/navigation'
import type { ReactNode } from 'react'

import { getCurrentUser } from '@/lib/auth/getCurrentUser'

export default async function AdminLayout({ children }: { children: ReactNode }) {
  const user = await getCurrentUser()
  // Allow the Payload create-first-user / login screens for unauthenticated visitors.
  // Authenticated non-admins are sent to the user dashboard.
  if (user && user.role !== 'admin') redirect('/dashboard')
  return children
}
