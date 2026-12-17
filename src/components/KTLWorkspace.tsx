'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import type { ReactNode } from 'react'

import { Logout } from '@/components/Logout'
import { labelForKey, marketScope } from '@/lib/ktl/display'

const navigation = [
  { href: '/overview', label: 'Overview' },
  { href: '/ktls', label: 'KTL profiles' },
  { href: '/map', label: 'KTL map' },
  { href: '/dashboard', label: 'KTL dashboard' },
]

export function KTLWorkspace({
  children,
  role,
  name,
  email,
}: {
  children: ReactNode
  role: string
  name?: string | null
  email: string
}) {
  const pathname = usePathname()
  const scope = marketScope(role)

  const navLink = (href: string, label: string) => (
    <Link
      key={href}
      className="hub-nav-link"
      href={href}
      aria-current={pathname === href || pathname.startsWith(`${href}/`) ? 'page' : undefined}
    >
      {label}
    </Link>
  )

  return (
    <div className="hub">
      <a className="hub-skip" href="#main-content">
        Skip to content
      </a>
      <header className="hub-masthead">
        <Link href="/overview" className="hub-brand">
          <span>KTL Excellence Hub</span>
          <span className="hub-brand-credit">
            Powered by <strong>Galderma</strong>
          </span>
        </Link>
        <details className="hub-account">
          <summary>
            <strong>{name || email}</strong>
            <span>
              {labelForKey(role)} · {scope}
            </span>
          </summary>
          <div className="hub-account-menu">
            {name && <p>{email}</p>}
            <Logout />
          </div>
        </details>
      </header>
      <div className="hub-layout">
        <aside className="hub-sidebar">
          <nav aria-label="KTL navigation">
            <div className="hub-nav-primary">
              {navigation.map(({ href, label }) => navLink(href, label))}
            </div>
            <div className="hub-nav-secondary">
              <p className="hub-kicker">Reviews</p>
              <div className="hub-nav-link hub-nav-planned">
                Annual reviews <span>Post-MVP</span>
              </div>
              {role === 'admin' && (
                <div className="hub-nav-admin">
                  <p className="hub-kicker">Admin</p>
                  {navLink('/ktl-admin/scoring', 'KTL setup')}
                  {navLink('/admin', 'Payload admin')}
                </div>
              )}
            </div>
          </nav>
        </aside>
        <main className="hub-main" id="main-content">
          {children}
        </main>
      </div>
    </div>
  )
}
