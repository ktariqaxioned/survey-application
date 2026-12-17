import type { ReactNode } from 'react'

import { KTLWorkspace } from '@/components/KTLWorkspace'
import { SiteHeader } from '@/components/SiteHeader'
import { PageShell } from '@/components/PageShell'
import { requireAuth } from '@/lib/auth/requireAuth'
import { site } from '@/lib/site'

export default async function AppLayout({ children }: { children: ReactNode }) {
  const user = await requireAuth()
  if (user.role !== 'user') {
    return (
      <KTLWorkspace role={user.role} name={user.name} email={user.email}>
        {children}
      </KTLWorkspace>
    )
  }

  return (
    <>
      <SiteHeader
        isAdmin={false}
        isSignedIn
        title={site.title}
        userEmail={user.email}
        userName={user.name}
      />
      <PageShell>{children}</PageShell>
    </>
  )
}
