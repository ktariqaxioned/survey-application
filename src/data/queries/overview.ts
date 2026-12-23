import { getPayloadClient } from '@/data/payload'
import type { AuthUser } from '@/data/queries/auth'
import type { Where } from 'payload'
import { annualReviewCutoff, reviewDueWhere } from '@/lib/ktl/display'

export async function getOverviewData(user: AuthUser, params: { market?: string }) {
  const payload = await getPayloadClient()
  const cutoff = annualReviewCutoff()
  const access = { user, overrideAccess: false as const }
  const markets = await payload.find({
    collection: 'ktl-markets',
    ...access,
    where: { active: { equals: true } },
    depth: 0,
    pagination: false,
    sort: 'name',
  })
  const homeMarket = markets.docs.length === 1 ? markets.docs[0] : undefined
  const requested = Number(params.market)
  const selected =
    params.market === 'all'
      ? undefined
      : markets.docs.some((market) => market.id === requested)
        ? requested
        : homeMarket && (params.market === undefined || markets.docs.length === 1)
          ? homeMarket.id
          : undefined
  const selectedMarket = markets.docs.find((market) => market.id === selected)
  const scoped = (extra: Where[]): Where => ({
    and: [
      { archived: { equals: false } },
      ...extra,
      ...(selected ? [{ market: { equals: selected } }] : []),
    ],
  })
  const [scored, reviews, drafts, openUpdates, recent, actions, archetypes] = await Promise.all([
    payload.find({
      collection: 'ktls',
      ...access,
      where: scoped([{ currentSubmission: { exists: true } }]),
      depth: 0,
      pagination: false,
      select: { currentResult: true },
    }),
    payload.find({
      collection: 'ktls',
      ...access,
      where: scoped([reviewDueWhere(cutoff)]),
      depth: 0,
      limit: 7,
      sort: 'dateOfProfiling',
    }),
    payload.find({
      collection: 'ktls',
      ...access,
      where: scoped([{ profileStatus: { equals: 'draft' } }]),
      depth: 0,
      limit: 7,
      sort: '-updatedAt',
    }),
    payload.find({
      collection: 'ktl-profile-drafts',
      ...access,
      where: {
        and: [
          { 'ktl.archived': { equals: false } },
          { 'ktl.profileStatus': { in: ['submitted', 'needs-update'] } },
          { 'ktl.dateOfProfiling': { greater_than: cutoff } },
          ...(selected ? [{ 'ktl.market': { equals: selected } }] : []),
        ],
      },
      depth: 1,
      limit: 7,
      sort: '-updatedAt',
    }),
    payload.find({
      collection: 'ktls',
      ...access,
      where: scoped([]),
      depth: 1,
      limit: 5,
      sort: '-updatedAt',
    }),
    payload.find({
      collection: 'ktl-actions',
      ...access,
      depth: 0,
      pagination: false,
      where: { active: { equals: true } },
    }),
    payload.find({
      collection: 'ktl-archetypes',
      ...access,
      depth: 0,
      pagination: false,
      where: { active: { equals: true } },
    }),
  ])

  return {
    markets,
    homeMarket,
    selected,
    selectedMarket,
    scored,
    reviews,
    drafts,
    openUpdates,
    recent,
    actions,
    archetypes,
  }
}
