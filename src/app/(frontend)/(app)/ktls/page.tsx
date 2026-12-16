import Link from 'next/link'
import config from '@payload-config'
import { getPayload } from 'payload'
import { requireUser } from '@/lib/auth/requireUser'
import { ktlUser, permittedMarketIDs } from '@/access/ktl'
import { KTLList } from './KTLList'

export const metadata = { title: 'KTL list | KTL Excellence Hub' }

type SearchParams = Record<string, string | string[] | undefined>
const param = (params: SearchParams, name: string) =>
  typeof params[name] === 'string' ? (params[name] as string) : ''

export default async function KTLListPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>
}) {
  const user = await requireUser()
  if (!ktlUser({ user } as never))
    return (
      <section className="ktl-panel">
        <h1>Access unavailable</h1>
        <p>Your account does not have a KTL role. Contact your administrator.</p>
      </section>
    )
  const params = await searchParams
  const payload = await getPayload({ config })
  const marketIDs = await permittedMarketIDs({ user, payload } as never)
  if (marketIDs !== true && !marketIDs.length)
    return (
      <section className="ktl-panel">
        <h1>No markets assigned</h1>
        <p>
          Ask your administrator to assign a market or region before you work with KTL profiles.
        </p>
      </section>
    )
  const where: Record<string, unknown>[] = [{ archived: { equals: false } }]
  if (marketIDs !== true) where.push({ market: { in: marketIDs } })
  const market = param(params, 'market')
  const domain = param(params, 'domain')
  const tier = param(params, 'tier')
  const status = param(params, 'status')
  if (market) where.push({ market: { equals: Number(market) } })
  if (domain) where.push({ domain: { equals: domain } })
  if (tier) where.push({ tier: { equals: tier } })
  if (status) where.push({ profileStatus: { equals: status } })
  const search = param(params, 'q').trim()
  if (search)
    where.push({
      or: [{ name: { contains: search } }, { institution: { contains: search } }],
    } as never)
  const sort = param(params, 'sort') || 'name'
  const sortFields = new Set([
    'name',
    'market',
    'domain',
    'tier',
    'profileStatus',
    'dateOfProfiling',
  ])
  const safeSort = sortFields.has(sort.replace(/^-/, '')) ? sort : 'name'
  const page = Math.max(1, Number(param(params, 'page')) || 1)
  const [records, markets] = await Promise.all([
    payload.find({
      collection: 'ktls',
      where: { and: where } as never,
      user,
      overrideAccess: false,
      depth: 1,
      limit: 25,
      page,
      sort: safeSort,
    }),
    payload.find({
      collection: 'ktl-markets',
      user,
      overrideAccess: false,
      depth: 0,
      limit: 100,
      sort: 'name',
    }),
  ])
  const canAdd = ['country', 'regional', 'global', 'admin'].includes(user.role)
  return (
    <KTLList
      records={records.docs}
      total={records.totalDocs}
      page={records.page ?? page}
      pages={records.totalPages}
      markets={markets.docs}
      canAdd={canAdd}
      query={{ q: search, market, domain, tier, status, sort: safeSort }}
    />
  )
}
