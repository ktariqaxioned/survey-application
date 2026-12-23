import { Card } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { cn } from '@/lib/utils'
import type { ComponentProps } from 'react'

export function ProfileCard({ className, ...props }: ComponentProps<typeof Card>) {
  return (
    <Card
      className={cn(
        'min-w-0 gap-3 rounded-none border bg-card p-5 ring-0 lg:p-7 [&_h2]:font-serif [&_h2]:text-xl',
        className,
      )}
      {...props}
    />
  )
}

export function FitBadge({ value, label }: { value: string; label: string }) {
  return (
    <Badge
      variant="outline"
      className={cn(
        'h-auto rounded-full py-1 text-[10px] font-semibold tracking-wide uppercase',
        (value === 'meets' || value === 'exceeds') &&
          'border-emerald-200 bg-emerald-50 text-emerald-800',
        value === 'does-not-meet' && 'border-orange-200 bg-orange-50 text-orange-800',
      )}
    >
      {label}
    </Badge>
  )
}

export const quadrantTileColors = {
  engage: 'bg-fuchsia-200',
  activate: 'bg-indigo-200',
  monitor: 'bg-zinc-100',
  develop: 'bg-orange-200',
} as const
