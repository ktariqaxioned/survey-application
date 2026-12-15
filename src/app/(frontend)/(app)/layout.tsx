import { redirect } from 'next/navigation'
import type { ReactNode } from 'react'
import { currentUser } from '@/lib/currentUser'
import { Logout } from '@/components/Logout'
import { PageShell } from '@/components/PageShell'

export default async function AppLayout({ children }: { children: ReactNode }) {
  const user = await currentUser()
  if (!user) redirect('/login')

  return (
    <PageShell>
      <nav className="mb-10 flex flex-wrap items-center justify-end gap-6 border-b border-slate-200 pb-5">
        {user.role === 'admin' && (
          <a href="/admin" className="font-medium text-teal-800 hover:underline">
            Open admin panel
          </a>
        )}
        <Logout />
      </nav>
      {children}
    </PageShell>
  )
}
