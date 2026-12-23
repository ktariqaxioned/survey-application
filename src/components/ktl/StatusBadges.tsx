import { Badge } from '@/components/ui/badge'
import { cn } from '@/lib/utils'
import type { Ktl } from '@/payload-types'

const domainColors = {
  gain: 'bg-foreground rounded-full',
  skin: 'bg-violet-500',
  both: 'bg-linear-to-r from-foreground to-violet-500 rounded-full',
}
const actionColors = {
  engage: 'bg-fuchsia-200',
  activate: 'bg-indigo-200',
  monitor: 'bg-zinc-100',
  develop: 'bg-orange-200',
}
export function DomainBadge({ domain }: { domain: Ktl['domain'] }) {
  return (
    <Badge variant="outline" className="h-auto rounded-none py-1">
      <span aria-hidden="true" className={cn('size-2', domainColors[domain])} />
      {domain.toUpperCase()}
    </Badge>
  )
}
export function TierBadge({ tier }: { tier: Ktl['tier'] }) {
  return <Badge className="h-auto rounded-none py-1">{tier.toUpperCase()}</Badge>
}
export function ActionBadge({ action, label }: { action: string; label: string }) {
  return (
    <Badge
      variant="outline"
      className={cn(
        'h-auto rounded-none py-1 text-foreground',
        actionColors[action as keyof typeof actionColors],
      )}
    >
      {label}
    </Badge>
  )
}
