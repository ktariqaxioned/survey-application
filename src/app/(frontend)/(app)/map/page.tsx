import { getMapData } from '@/data/queries/map'
import { requireUser } from '@/lib/auth/requireUser'
import { ktlUser } from '@/access/ktl'
import { actionKeys, roleKeys } from '@/lib/ktl/display'
import { MapExplorer } from './MapExplorer'

export const metadata = { title: 'Map | KTL Excellence Hub' }
export default async function MapPage({
  searchParams,
}: {
  searchParams: Promise<{
    action?: string | string[]
    archetype?: string | string[]
    market?: string | string[]
  }>
}) {
  const user = await requireUser()
  if (!ktlUser({ user } as never))
    return (
      <section className="grid gap-3 border bg-card p-6 [&>h1]:font-serif [&>h1]:text-2xl [&>p]:text-sm [&>p]:text-muted-foreground">
        <h1>Access unavailable</h1>
      </section>
    )
  const data = await getMapData(user)
  if (!data)
    return (
      <section className="grid gap-3 border bg-card p-6 [&>h1]:font-serif [&>h1]:text-2xl [&>p]:text-sm [&>p]:text-muted-foreground">
        <h1>No markets assigned</h1>
        <p>Ask your administrator to assign a market or region.</p>
      </section>
    )
  const { entries, markets, archetypes, actions, rule } = data
  const params = await searchParams
  const initialAction = actionKeys.find((key) => key === params.action) ?? ''
  const initialArchetype = roleKeys.find((key) => key === params.archetype) ?? ''
  const initialMarket =
    typeof params.market === 'string' && markets.includes(params.market) ? params.market : ''
  return (
    <MapExplorer
      key={`${initialAction}:${initialArchetype}:${initialMarket}`}
      initialAction={initialAction}
      initialArchetype={initialArchetype}
      initialMarket={initialMarket}
      entries={entries}
      markets={markets}
      archetypes={archetypes.docs.map((item) => ({
        key: item.key,
        label: item.label,
        description: item.description,
      }))}
      actions={actions.docs.map((item) => ({
        key: item.key,
        label: item.label,
        description: item.description,
      }))}
      ruleVersion={rule?.version}
      thresholds={{
        influence: rule?.influenceThreshold ?? 7,
        advocacy: rule?.advocacyThreshold ?? 8,
      }}
    />
  )
}
