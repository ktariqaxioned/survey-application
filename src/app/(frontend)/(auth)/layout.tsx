import { AuthShell } from '@/components/ktl/AuthShell'
import { redirect } from 'next/navigation'
import type { ReactNode } from 'react'

import { getCurrentUser } from '@/data/queries/auth'
import { homeForRole } from '@/lib/auth/homeForRole'

export default async function AuthLayout({ children }: { children: ReactNode }) {
  const user = await getCurrentUser()
  if (user) redirect(homeForRole(user.role))

  return <AuthShell>{children}</AuthShell>
}
