import { redirect } from 'next/navigation'
import type { ReactNode } from 'react'

import { getCurrentUser } from '@/lib/auth/getCurrentUser'
import { homeForRole } from '@/lib/auth/homeForRole'

export default async function AuthLayout({ children }: { children: ReactNode }) {
  const user = await getCurrentUser()
  if (user) redirect(homeForRole(user.role))
  return <main className="mx-auto w-full max-w-md px-5 py-10 sm:py-16">{children}</main>
}
