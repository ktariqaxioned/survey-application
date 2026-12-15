import type { ReactNode } from 'react'

import { SiteHeader } from '@/components/SiteHeader'
import { PageShell } from '@/components/PageShell'
import { requireAuth } from '@/lib/auth/requireAuth'
import { site } from '@/lib/site'

export default async function AppLayout({ children }: { children: ReactNode }) {
  const user = await requireAuth()

  return (
    <>
      <SiteHeader
        isAdmin={user.role === 'admin'}
        isSignedIn
        title={site.title}
        userEmail={user.email}
        userName={user.name}
      />
      <PageShell>{children}</PageShell>
    </>
  )
}
