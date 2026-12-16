'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'

import { AccountMenu } from '@/components/AccountMenu'

type SiteHeaderProps = {
  isAdmin: boolean
  isSignedIn: boolean
  title: string
  userEmail?: string
  userName?: string | null
}

const linkClass =
  'rounded-lg px-3 py-2 text-sm font-medium text-slate-600 transition hover:bg-teal-50 hover:text-teal-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700'

export function SiteHeader({ isAdmin, isSignedIn, title, userEmail, userName }: SiteHeaderProps) {
  const pathname = usePathname()
  const displayTitle =
    pathname.startsWith('/ktls') || pathname.startsWith('/map') || pathname.startsWith('/ktl-admin') || pathname === '/dashboard'
      ? 'KTL Excellence Hub'
      : title

  const navClass = (href: string) => {
    const isCurrentPage = pathname === href
    return `${linkClass} ${isCurrentPage ? 'bg-teal-50 text-teal-900' : ''}`
  }

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 shadow-sm backdrop-blur">
      <div className="mx-auto flex max-w-screen-2xl flex-wrap items-center justify-between gap-x-8 gap-y-3 px-5 py-4 sm:px-8 lg:px-12">
        <Link
          href={isSignedIn ? '/ktls' : '/'}
          className="inline-flex shrink-0 items-center gap-3 text-lg font-semibold tracking-tight text-slate-950"
        >
          <span
            aria-hidden="true"
            className="grid size-9 place-items-center rounded-xl bg-teal-800 text-lg text-white shadow-sm"
          >
            ✓
          </span>
          <span>{displayTitle}</span>
        </Link>
        {isSignedIn ? (
          <nav aria-label="Main navigation" className="flex flex-wrap items-center gap-1 sm:gap-2">
            <Link href="/ktls" className={navClass('/ktls')}>
              KTL list
            </Link>
            <Link href="/map" className={navClass('/map')}>
              Map
            </Link>
            <Link href="/dashboard" className={navClass('/dashboard')}>
              Dashboard
            </Link>
            {isAdmin ? (
              <>
                <Link href="/ktl-admin/scoring" className={navClass('/ktl-admin/scoring')}>
                  KTL setup
                </Link>
                <Link href="/admin" className={linkClass}>
                  Payload admin
                </Link>
              </>
            ) : null}
            <AccountMenu
              email={userEmail ?? ''}
              isAdmin={isAdmin}
              name={userName || userEmail || 'Account'}
            />
          </nav>
        ) : null}
      </div>
    </header>
  )
}
