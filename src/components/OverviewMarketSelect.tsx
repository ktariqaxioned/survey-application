'use client'

import { useRouter } from 'next/navigation'

export function OverviewMarketSelect({
  markets,
  value,
}: {
  markets: { id: number; name: string; yours: boolean }[]
  value: string
}) {
  const router = useRouter()

  return (
    <label className="hub-ovm">
      Market
      <select
        className="hub-market-select"
        value={value}
        onChange={(event) => {
          const next = event.target.value
          router.push(next ? `/overview?market=${next}` : '/overview?market=all')
        }}
      >
        {markets.length > 1 && <option value="">All markets</option>}
        {markets.map((market) => (
          <option key={market.id} value={market.id}>
            {market.name}
            {market.yours ? ' (your market)' : ''}
          </option>
        ))}
      </select>
    </label>
  )
}
