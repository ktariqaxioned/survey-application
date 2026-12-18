import Link from 'next/link'
import config from '@payload-config'
import { getPayload, type Where } from 'payload'

import { OverviewMarketSelect } from '@/components/OverviewMarketSelect'
import { KTLProfileStatus } from '@/components/KTLProfileStatus'
import { requireUser } from '@/lib/auth/requireUser'
import {
  actionKeys,
  annualReviewCutoff,
  formatProfileDate,
  labelForKey,
  profileHref,
  profileResults,
  reviewDueWhere,
  roleKeys,
  strategicActions,
  suggestedRoles,
} from '@/lib/ktl/display'

export const metadata = { title: 'Overview | KTL Excellence Hub' }

const clockFormat = new Intl.DateTimeFormat('en-GB', {
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
  timeZone: 'UTC',
})

function formatClock(value: string) {
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? '' : clockFormat.format(date)
}

function listHref(marketID: number | undefined, query: Record<string, string> = {}) {
  const params = new URLSearchParams(query)
  if (marketID) params.set('market', String(marketID))
  const search = params.toString()
  return search ? `/ktls?${search}` : '/ktls'
}

function mapHref(marketName: string | undefined, query: Record<string, string> = {}) {
  const params = new URLSearchParams(query)
  if (marketName) params.set('market', marketName)
  const search = params.toString()
  return search ? `/map?${search}` : '/map'
}

export default async function OverviewPage({
  searchParams,
}: {
  searchParams: Promise<{ market?: string }>
}) {
  const user = await requireUser()

  const payload = await getPayload({ config })
  const cutoff = annualReviewCutoff()
  const access = { user, overrideAccess: false as const }
  const params = await searchParams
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

  const results = scored.docs.map((record) => profileResults(record.currentResult))
  const actionConfig = new Map(actions.docs.map((action) => [action.key, action]))
  const roleConfig = new Map(archetypes.docs.map((item) => [item.key, item]))
  const readyToActivate = results.filter((result) => result.action === 'activate').length
  const atHome = Boolean(selectedMarket && homeMarket && selectedMarket.id === homeMarket.id)
  const marketOptions = markets.docs.map((market) => ({
    id: market.id,
    name: market.name,
    yours: markets.docs.length === 1,
  }))
  const attention = [
    ...reviews.docs.map((record) => ({
      record,
      detail: `Last profiled ${formatProfileDate(record.dateOfProfiling)}`,
      label: 'Yearly review due',
      reviewDue: true,
      editing: false,
      status: record.profileStatus,
    })),
    ...drafts.docs.map((record) => ({
      record,
      detail: 'Results appear after submission',
      label: 'Draft not submitted',
      reviewDue: false,
      editing: false,
      status: record.profileStatus,
    })),
    ...openUpdates.docs.flatMap(({ ktl, editor, updatedAt }) => {
      if (typeof ktl !== 'object') return []
      const editorName = typeof editor === 'object' ? editor.name || 'Team member' : 'Team member'
      const clock = formatClock(updatedAt)
      return [
        {
          record: ktl,
          detail: clock ? `${editorName} since ${clock}` : editorName,
          label: 'Being edited',
          reviewDue: false,
          editing: true,
          status: 'needs-update' as const,
        },
      ]
    }),
  ].slice(0, 7)

  return (
    <div className="hub-overview">
      <header className="hub-overview-head">
        <div>
          <p className="hub-kicker">{selectedMarket?.name ?? 'All markets'}</p>
          <h1>Overview</h1>
          <p>
            {atHome ? 'Your market at a glance. ' : 'KTL network at a glance. '}
            Select any number to see who is behind it.
          </p>
          {marketOptions.length > 0 && (
            <OverviewMarketSelect markets={marketOptions} value={selected ? String(selected) : ''} />
          )}
        </div>
        <div className="hub-overview-actions">
          <Link className="hub-button hub-button-outline" href={mapHref(selectedMarket?.name)}>
            Explore the map
          </Link>
          <Link className="hub-button" href="/ktls/new">
            <span aria-hidden="true">+</span> Add a KTL
          </Link>
        </div>
      </header>

      <div className="hub-metrics">
        <Link className="hub-metric" href={listHref(selected, { status: 'scored' })}>
          <span>Active profiles</span>
          <strong>{scored.totalDocs}</strong>
          <p>Submitted and scored</p>
        </Link>
        <Link className="hub-metric" href={mapHref(selectedMarket?.name, { action: 'activate' })}>
          <span>Ready to activate</span>
          <strong>{readyToActivate}</strong>
          <p>High influence and advocacy</p>
        </Link>
        <Link className="hub-metric" href={listHref(selected, { status: 'review-due' })}>
          <span>Reviews due</span>
          <strong>{reviews.totalDocs}</strong>
          <p>Profiled more than 12 months ago</p>
        </Link>
        <Link className="hub-metric" href={listHref(selected, { status: 'draft' })}>
          <span>Drafts</span>
          <strong>{drafts.totalDocs}</strong>
          <p>Not submitted yet</p>
        </Link>
      </div>

      <div className="hub-overview-grid hub-overview-primary">
        <section className="hub-panel" aria-labelledby="strategy-heading">
          <header className="hub-panel-header">
            <h2 id="strategy-heading">Strategic importance</h2>
            <Link className="hub-text-link" href={mapHref(selectedMarket?.name)}>
              Open the map
            </Link>
          </header>
          <div className="hub-strategy-grid">
            {actionKeys.map((key) => (
              <Link
                key={key}
                href={mapHref(selectedMarket?.name, { action: key })}
                className={`hub-strategy hub-action-${key}`}
              >
                <h3>{actionConfig.get(key)?.label ?? labelForKey(key)}</h3>
                <strong>{results.filter((result) => result.action === key).length}</strong>
                <p>{actionConfig.get(key)?.description ?? strategicActions[key]}</p>
              </Link>
            ))}
          </div>
          <p className="hub-muted hub-strategy-note">
            Influence up, advocacy across. A discussion aid, not a label. Sample cut-offs until the
            rules workshop.
          </p>
        </section>

        <section className="hub-panel" aria-labelledby="attention-heading">
          <h2 id="attention-heading" className="hub-panel-title">
            Needs your attention
          </h2>
          {attention.length ? (
            <ul className="hub-panel-list">
              {attention.map(({ record, detail, label, reviewDue, editing, status }) => (
                <li key={`${record.id}-${label}`}>
                  <div>
                    <Link className="hub-record-link" href={profileHref(record)}>
                      {record.name}
                    </Link>
                    {detail && <p className="hub-muted">{detail}</p>}
                  </div>
                  <KTLProfileStatus
                    status={status}
                    reviewDue={reviewDue}
                    editing={editing}
                    label={label}
                  />
                </li>
              ))}
            </ul>
          ) : (
            <p className="hub-muted">Nothing needs you right now.</p>
          )}
          {reviews.totalDocs > reviews.docs.length && (
            <Link
              className="hub-text-link hub-panel-more"
              href={listHref(selected, { status: 'review-due' })}
            >
              View all reviews due
            </Link>
          )}
          {drafts.totalDocs > drafts.docs.length && (
            <Link
              className="hub-text-link hub-panel-more"
              href={listHref(selected, { status: 'draft' })}
            >
              View all drafts
            </Link>
          )}
        </section>
      </div>

      <div className="hub-overview-grid">
        <section className="hub-panel" aria-labelledby="roles-heading">
          <h2 id="roles-heading" className="hub-panel-title">
            Roles KTLs may suit
          </h2>
          <ul className="hub-panel-list">
            {roleKeys.map((key) => {
              const role = roleConfig.get(key) ?? suggestedRoles[key]
              const count = results.filter((result) => result.roles.includes(key)).length
              return (
                <li key={key}>
                  <div>
                    <p>{role.label}</p>
                    <p className="hub-muted">{role.description}</p>
                  </div>
                  <Link
                    className="hub-ghost-link"
                    href={mapHref(selectedMarket?.name, { archetype: key })}
                    aria-label={`${count} KTLs may suit ${role.label}. Show them`}
                  >
                    {count} {count === 1 ? 'KTL' : 'KTLs'}
                  </Link>
                </li>
              )
            })}
          </ul>
        </section>

        <section className="hub-panel" aria-labelledby="recent-heading">
          <h2 id="recent-heading" className="hub-panel-title">
            Recently updated
          </h2>
          {recent.docs.length ? (
            <ul className="hub-panel-list hub-recent-list">
              {recent.docs.map((record) => (
                <li key={record.id}>
                  <div>
                    <Link className="hub-record-link" href={profileHref(record)}>
                      {record.name}
                    </Link>
                    <p className="hub-muted">
                      {[
                        typeof record.specialty === 'object' && record.specialty?.label,
                        record.institution,
                        typeof record.market === 'object' && record.market?.name,
                      ]
                        .filter(Boolean)
                        .join(' · ')}
                    </p>
                  </div>
                  <time className="hub-muted" dateTime={record.updatedAt}>
                    {formatProfileDate(record.updatedAt)}
                  </time>
                </li>
              ))}
            </ul>
          ) : (
            <p className="hub-muted">Profiles will appear here as they are updated.</p>
          )}
        </section>
      </div>
    </div>
  )
}
