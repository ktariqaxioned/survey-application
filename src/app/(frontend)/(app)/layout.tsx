import Link from 'next/link'
import type { ReactNode } from 'react'

import { Logout } from '@/components/Logout'
import { PageShell } from '@/components/PageShell'
import { requireAuth } from '@/lib/auth/requireAuth'

export default async function AppLayout({ children }: { children: ReactNode }) {
  const user = await requireAuth()
  const isAdmin = user.role === 'admin'

  return (
    <PageShell>
      <nav className="mb-10 flex flex-wrap items-center justify-end gap-6 border-b border-slate-200 pb-5">
        {isAdmin ? (
          <>
            <Link href="/manage" className="font-medium text-teal-800 hover:underline">
              Manage
            </Link>
            <Link href="/manage/admins" className="font-medium text-teal-800 hover:underline">
              Admin management
            </Link>
            <a href="/admin" className="font-medium text-teal-800 hover:underline">
              Open admin panel
            </a>
          </>
        ) : (
          <Link href="/dashboard" className="font-medium text-teal-800 hover:underline">
            Dashboard
          </Link>
        )}
        <Logout />
      </nav>
      {children}
    </PageShell>
  )
}
