import { getPayloadClient } from '@/data/payload'
import type { AuthUser } from '@/data/queries/auth'
import type { Where } from 'payload'
import { permittedMarketIDs } from '@/access/ktl'
import type { MapResult } from '@/lib/ktl/map-data'

export async function getMapData(user: AuthUser) {
  const payload = await getPayloadClient(),
    marketIDs = await permittedMarketIDs({ user, payload } as never)
  if (marketIDs !== true && !marketIDs.length) return null
  const filters: Where[] = [
    { archived: { equals: false } },
    { currentSubmission: { exists: true } },
  ]
  if (marketIDs !== true) filters.push({ market: { in: marketIDs } })
  const [records, rules, archetypes, actions] = await Promise.all([
    payload.find({
      collection: 'ktls',
      where: { and: filters },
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
  return { entries, markets, archetypes, actions, rule }
}
