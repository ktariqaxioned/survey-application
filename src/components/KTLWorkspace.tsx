'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import type { ReactNode } from 'react'
import { ChevronDown } from 'lucide-react'

import { Logout } from '@/components/Logout'
import { WorkspaceBrand } from '@/components/ktl/WorkspaceBrand'
import { Badge } from '@/components/ui/badge'
import { cn } from '@/lib/utils'

const navigation = [
  { href: '/overview', label: 'Overview' },
  { href: '/ktls', label: 'KTL profiles' },
  { href: '/map', label: 'KTL map' },
  { href: '/dashboard', label: 'KTL dashboard' },
]

export function KTLWorkspace({
  children,
  role,
  roleLabel,
  scope,
  name,
  email,
}: {
  children: ReactNode
  role: string
  roleLabel: string
  scope: string
  name?: string | null
  email: string
}) {
  const pathname = usePathname()

  const navLink = (href: string, label: string) => {
    const current = pathname === href || pathname.startsWith(`${href}/`)
    return (
      <Link
        key={href}
        aria-current={current ? 'page' : undefined}
        href={href}
        className={cn(
          'flex min-h-10 items-center border-l-[3px] border-transparent px-3 py-2 text-sm hover:bg-accent md:px-5',
          current && 'border-l-primary bg-accent font-semibold',
        )}
      >
        {label}
      </Link>
    )
  }

  return (
    <div className="min-h-dvh bg-background text-sm text-foreground print:bg-white">
      <a
        className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:bg-card focus:p-3"
        href="#main-content"
      >
        Skip to content
      </a>
      <header className="print:hidden sticky top-0 z-40 grid min-h-[84px] grid-cols-[1fr_auto] items-center gap-3 border-b bg-card px-4 py-3 md:grid-cols-[1fr_auto_1fr] md:px-8">
        <div className="hidden md:block" />
        <WorkspaceBrand href="/overview" />
        <details className="group relative min-w-0 justify-self-end">
          <summary className="flex max-w-[45vw] cursor-pointer list-none items-center gap-2 border bg-card px-3 py-2 text-right [&::-webkit-details-marker]:hidden sm:max-w-64">
            <span className="grid min-w-0">
              <strong className="truncate text-xs sm:text-sm">{name || email}</strong>
              <span className="truncate text-xs text-muted-foreground">
                {roleLabel} · {scope}
              </span>
            </span>
            <ChevronDown
              className="size-4 shrink-0 transition-transform group-open:rotate-180"
              aria-hidden="true"
            />
          </summary>
          <div className="absolute right-0 z-50 mt-1 w-60 max-w-[90vw] border bg-card p-2 shadow-md">
            {name && <p className="break-all px-3 py-2 text-sm">{email}</p>}
            <Logout />
          </div>
        </details>
      </header>
      <div className="print:block md:grid md:grid-cols-[232px_minmax(0,1fr)] md:items-start">
        <aside className="print:hidden border-b bg-card md:sticky md:top-[84px] md:h-[calc(100dvh-84px)] md:overflow-y-auto md:border-r md:border-b-0 md:py-4">
          <nav aria-label="KTL navigation">
            <div className="flex flex-wrap md:block">
              {navigation.map(({ href, label }) => navLink(href, label))}
            </div>
            <div className="flex flex-wrap items-center md:mt-5 md:block">
              <p className="hidden px-5 pb-1 text-xs font-bold tracking-widest text-muted-foreground uppercase md:block">
                Reviews
              </p>
              <div className="flex items-center gap-2 px-3 py-2 text-sm md:px-5">
                Annual reviews{' '}
                <Badge variant="outline" className="rounded-none">
                  Post-MVP
                </Badge>
              </div>
              {role === 'admin' && (
                <div className="flex flex-wrap md:mt-4 md:block md:border-t md:pt-4">
                  <p className="hidden px-5 pb-1 text-xs font-bold tracking-widest text-muted-foreground uppercase md:block">
                    Admin
                  </p>
                  {navLink('/ktl-admin/scoring', 'KTL setup')}
                  {navLink('/admin', 'Payload admin')}
                </div>
              )}
            </div>
          </nav>
        </aside>
        <main
          className="min-w-0 px-4 pt-6 pb-16 sm:px-6 lg:px-8 lg:pt-10 print:p-0"
          id="main-content"
        >
          {children}
        </main>
      </div>
    </div>
  )
}
