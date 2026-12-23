'use client'

import { useRouter } from 'next/navigation'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'

export function OverviewMarketSelect({
  markets,
  value,
}: {
  markets: { id: number; name: string; yours: boolean }[]
  value: string
}) {
  const router = useRouter()
  const items = [
    ...(markets.length > 1 || !value ? [{ value: 'all', label: 'All markets' }] : []),
    ...markets.map((market) => ({
      value: String(market.id),
      label: market.name + (market.yours ? ' (your market)' : ''),
    })),
  ]

  return (
    <div className="flex flex-wrap items-center gap-2 text-sm">
      <span>Showing</span>
      <Select
        items={items}
        value={value || 'all'}
        onValueChange={(next) => {
          if (next) router.push(`/overview?market=${encodeURIComponent(next)}`)
        }}
      >
        <SelectTrigger aria-label="Market" className="max-w-full rounded-none bg-card">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {items.map((item) => (
            <SelectItem key={item.value} value={item.value}>
              {item.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  )
}
