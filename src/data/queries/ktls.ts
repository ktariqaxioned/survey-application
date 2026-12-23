import { getPayloadClient } from '@/data/payload'
import type { AuthUser } from '@/data/queries/auth'
import type { Where } from 'payload'
import { permittedMarketIDs } from '@/access/ktl'
import { annualReviewCutoff, marketScope, reviewDueWhere } from '@/lib/ktl/display'

export type SearchParams = Record<string, string | string[] | undefined>
const param = (params: SearchParams, name: string) =>
  typeof params[name] === 'string' ? (params[name] as string) : ''

const pageSize = 25
const sortFields = new Set(['name', 'market', 'domain', 'tier', 'profileStatus', 'dateOfProfiling'])

export async function getKTLDirectory(user: AuthUser, params: SearchParams) {
  const payload = await getPayloadClient()
  const access = { user, overrideAccess: false }
  const marketIDs = await permittedMarketIDs({ user, payload } as never)
  if (marketIDs !== true && !marketIDs.length) return null
  const scope: Where[] = [{ archived: { equals: false } }]
  if (marketIDs !== true) scope.push({ market: { in: marketIDs } })
  const market = param(params, 'market')
  const domain = param(params, 'domain')
  const tier = param(params, 'tier')
  const status = param(params, 'status')
  const search = param(params, 'q').trim()
  const cutoff = annualReviewCutoff()
  const where = [...scope]
  if (market && Number.isSafeInteger(Number(market)))
    where.push({ market: { equals: Number(market) } })
  if (domain) where.push({ domain: { equals: domain } })
  if (tier) where.push({ tier: { equals: tier } })
  if (status === 'review-due') where.push(reviewDueWhere(cutoff))
  else if (status === 'scored') {
    where.push({ profileStatus: { in: ['submitted', 'needs-update'] } })
    where.push({ currentSubmission: { exists: true } })
  } else if (status) where.push({ profileStatus: { equals: status } })
  if (search) {
    const specialties = await payload.find({
      collection: 'ktl-reference-lists',
      ...access,
      where: { kind: { equals: 'specialty' }, label: { contains: search } },
      pagination: false,
      depth: 0,
      select: {},
    })
    const matches: Where[] = [{ name: { contains: search } }, { institution: { contains: search } }]
    if (specialties.docs.length)
      matches.push({ specialty: { in: specialties.docs.map(({ id }) => id) } })
    where.push({ or: matches })
  }
  const requestedSort = param(params, 'sort')
  const sort = sortFields.has(requestedSort.replace(/^-/, '')) ? requestedSort : 'name'
  const requestedPage = Number(param(params, 'page'))
  const page = Number.isSafeInteger(requestedPage) && requestedPage > 0 ? requestedPage : 1

  const [records, markets, scopedCount, reviews, drafts, actions, archetypes] = await Promise.all([
    payload.find({
      collection: 'ktls',
      ...access,
      where: { and: where },
      depth: 1,
      limit: pageSize,
      page,
      sort: [sort, 'id'],
    }),
    payload.find({
      collection: 'ktl-markets',
      ...access,
      depth: 0,
      pagination: false,
      sort: 'name',
    }),
    payload.count({ collection: 'ktls', ...access, where: { and: scope } }),
    payload.count({
      collection: 'ktls',
      ...access,
      where: { and: [...scope, reviewDueWhere(cutoff)] },
    }),
    payload.count({
      collection: 'ktls',
      ...access,
      where: { and: [...scope, { profileStatus: { equals: 'draft' } }] },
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

  const duplicates = new Set<string>()
  if (records.docs.length) {
    const names = [...new Set(records.docs.map((record) => record.name))]
    const sameNames = await payload.find({
      collection: 'ktls',
      ...access,
      where: { and: [...scope, { name: { in: names } }] },
      depth: 0,
      pagination: false,
      select: { name: true },
    })
    const seen = new Set<string>()
    for (const { name } of sameNames.docs) {
      if (seen.has(name)) duplicates.add(name)
      seen.add(name)
    }
  }

  return {
    records: records.docs,
    total: records.totalDocs,
    scopedTotal: scopedCount.totalDocs,
    reviewCount: reviews.totalDocs,
    draftCount: drafts.totalDocs,
    cutoff,
    scope: marketScope(user.role),
    page,
    pageSize,
    pages: records.totalPages,
    markets: markets.docs,
    actions: Object.fromEntries(actions.docs.map(({ key, label }) => [key, label])),
    roles: Object.fromEntries(archetypes.docs.map(({ key, label }) => [key, label])),
    duplicateNames: [...duplicates],
    query: { q: search, market, domain, tier, status, sort },
  }
}
