import Link from 'next/link'
import { redirect } from 'next/navigation'
import type { ReactNode } from 'react'

import { getCurrentUser } from '@/lib/auth/getCurrentUser'
import { homeForRole } from '@/lib/auth/homeForRole'

export default async function AuthLayout({ children }: { children: ReactNode }) {
  const user = await getCurrentUser()
  if (user) redirect(homeForRole(user.role))

  return (
    <div className="hub">
      <a className="hub-skip" href="#auth-content">
        Skip to content
      </a>
      <header className="hub-masthead hub-masthead-solo">
        <Link href="/" className="hub-brand">
          <span>KTL Excellence Hub</span>
          <span className="hub-brand-credit">
            Powered by <strong>Galderma</strong>
          </span>
        </Link>
      </header>
      <main className="hub-auth-main" id="auth-content">
        {children}
      </main>
    </div>
  )
}
