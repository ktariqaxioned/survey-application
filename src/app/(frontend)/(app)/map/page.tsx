import config from '@payload-config'
import { getPayload } from 'payload'
import { requireUser } from '@/lib/auth/requireUser'
import { ktlUser, permittedMarketIDs } from '@/access/ktl'
import { actionKeys, roleKeys } from '@/lib/ktl/display'
import { MapExplorer } from './MapExplorer'
import type { MapResult } from './map-data'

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
  const payload = await getPayload({ config }),
    marketIDs = await permittedMarketIDs({ user, payload } as never)
  if (marketIDs !== true && !marketIDs.length)
    return (
      <section className="grid gap-3 border bg-card p-6 [&>h1]:font-serif [&>h1]:text-2xl [&>p]:text-sm [&>p]:text-muted-foreground">
        <h1>No markets assigned</h1>
        <p>Ask your administrator to assign a market or region.</p>
      </section>
    )
  const where: any = {
    and: [{ archived: { equals: false } }, { currentSubmission: { exists: true } }],
  }
  if (marketIDs !== true) where.and.push({ market: { in: marketIDs } })
  const [records, rules, archetypes, actions] = await Promise.all([
    payload.find({
      collection: 'ktls',
      where,
      user,
      overrideAccess: false,
      depth: 1,
      pagination: false,
      limit: 2000,
      sort: 'name',
    }),
    payload.find({
      collection: 'ktl-scoring-rules',
      sort: '-version',
      limit: 1,
      depth: 0,
      overrideAccess: true,
    }),
    payload.find({
      collection: 'ktl-archetypes',
      where: { active: { equals: true } },
      pagination: false,
      depth: 0,
      user,
      overrideAccess: false,
    }),
    payload.find({
      collection: 'ktl-actions',
      where: { active: { equals: true } },
      pagination: false,
      depth: 0,
      user,
      overrideAccess: false,
    }),
  ])
  const entries = records.docs
    .filter(
      (record) => record.profileStatus === 'submitted' || record.profileStatus === 'needs-update',
    )
    .map((record) => ({
      ...record,
      result:
        record.currentResult &&
        typeof record.currentResult === 'object' &&
        !Array.isArray(record.currentResult)
          ? (record.currentResult as MapResult)
          : {},
      marketLabel: typeof record.market === 'object' ? record.market.name : 'Market',
    }))
  const markets = [...new Set(entries.map((entry) => entry.marketLabel))].sort()
  const rule = rules.docs[0]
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
