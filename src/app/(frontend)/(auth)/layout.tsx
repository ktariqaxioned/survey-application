import { redirect } from 'next/navigation'
import type { ReactNode } from 'react'

import { SiteHeader } from '@/components/SiteHeader'
import { getCurrentUser } from '@/lib/auth/getCurrentUser'
import { homeForRole } from '@/lib/auth/homeForRole'
import { site } from '@/lib/site'

export default async function AuthLayout({ children }: { children: ReactNode }) {
  const user = await getCurrentUser()
  if (user) redirect(homeForRole(user.role))
  return (
    <>
      <SiteHeader isAdmin={false} isSignedIn={false} title={site.title} />
      <main className="mx-auto w-full max-w-md px-5 py-10 sm:py-16">{children}</main>
    </>
  )
}
