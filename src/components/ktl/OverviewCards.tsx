import Link from 'next/link'
import type { ReactNode } from 'react'

import { Card, CardContent, CardHeader } from '@/components/ui/card'
import { cn } from '@/lib/utils'

export function OverviewMetricCard({
  href,
  label,
  count,
  description,
}: {
  href: string
  label: string
  count: number
  description: string
}) {
  return (
    <Link
      href={href}
      aria-label={`${label} ${count}: ${description}`}
      className="block min-w-0 focus-visible:ring-2 focus-visible:ring-ring"
    >
      <Card className="h-full gap-1 rounded-none border border-border p-4 ring-0 transition-colors hover:bg-accent sm:p-5">
        <span className="text-xs font-bold tracking-widest text-muted-foreground uppercase">
          {label}
        </span>
        <strong className="font-serif text-4xl font-normal tabular-nums">{count}</strong>
        <p className="text-xs text-muted-foreground sm:text-sm">{description}</p>
      </Card>
    </Link>
  )
}

export function OverviewPanel({
  id,
  title,
  action,
  children,
}: {
  id: string
  title: string
  action?: ReactNode
  children: ReactNode
}) {
  return (
    <section aria-labelledby={id} className="min-w-0">
      <Card className="h-full gap-4 rounded-none border border-border p-5 ring-0 lg:p-7">
        <CardHeader className="flex flex-wrap items-baseline justify-between gap-2 p-0">
          <h2 id={id} className="font-serif text-xl font-normal uppercase">
            {title}
          </h2>
          {action}
        </CardHeader>
        <CardContent className="min-w-0 p-0">{children}</CardContent>
      </Card>
    </section>
  )
}

const actionColors = {
  engage: 'border-t-fuchsia-200',
  activate: 'border-t-indigo-200',
  monitor: 'border-t-zinc-300',
  develop: 'border-t-orange-200',
} as const

export function StrategyCard({
  action,
  href,
  label,
  count,
  description,
}: {
  action: keyof typeof actionColors
  href: string
  label: string
  count: number
  description: string
}) {
  return (
    <Link
      href={href}
      className={cn(
        'flex min-h-32 min-w-0 flex-col gap-1 border border-border border-t-[6px] bg-card p-3 transition-colors hover:bg-accent focus-visible:z-10 focus-visible:ring-2 focus-visible:ring-ring sm:p-4',
        actionColors[action],
      )}
    >
      <h3 className="text-xs font-bold tracking-wide uppercase">{label}</h3>
      <strong className="font-serif text-3xl font-normal tabular-nums">{count}</strong>
      <p className="text-xs leading-relaxed text-muted-foreground">{description}</p>
    </Link>
  )
}

export function OverviewList({ children }: { children: ReactNode }) {
  return <ul className="divide-y divide-border">{children}</ul>
}

export function OverviewListItem({ children }: { children: ReactNode }) {
  return (
    <li className="flex min-h-14 flex-wrap items-center justify-between gap-2 py-2 first:pt-0 last:pb-0 [&>div]:min-w-0 [&>div]:flex-1 [&>div]:break-words">
      {children}
    </li>
  )
}
