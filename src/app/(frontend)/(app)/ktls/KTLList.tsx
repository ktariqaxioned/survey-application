import Link from 'next/link'

import { KTLProfileStatus } from '@/components/KTLProfileStatus'
import {
  formatProfileDate,
  isReviewDue,
  labelForKey,
  profileHref,
  profileResults,
  suggestedRoles,
} from '@/lib/ktl/display'
import type { Ktl, KtlAction, KtlArchetype, KtlMarket } from '@/payload-types'

type Query = {
  q: string
  market: string
  domain: string
  tier: string
  status: string
  sort: string
}

export function KTLList({
  records,
  total,
  scopedTotal,
  reviewCount,
  draftCount,
  cutoff,
  scope,
  page,
  pageSize,
  pages,
  markets,
  actions,
  roles,
  duplicateNames,
  query,
}: {
  records: Ktl[]
  total: number
  scopedTotal: number
  reviewCount: number
  draftCount: number
  cutoff: string
  scope: string
  page: number
  pageSize: number
  pages: number
  markets: KtlMarket[]
  actions: Partial<Record<KtlAction['key'], string>>
  roles: Partial<Record<KtlArchetype['key'], string>>
  duplicateNames: string[]
  query: Query
}) {
  function listHref(changes: Partial<Query> & { page?: string }) {
    const next = new URLSearchParams()
    for (const [key, value] of Object.entries({ ...query, ...changes })) {
      if (value && !(key === 'sort' && value === 'name')) next.set(key, value)
    }
    return next.size ? `/ktls?${next}` : '/ktls'
  }
  const filtered = Boolean(query.q || query.market || query.domain || query.tier || query.status)
  const sortDirection = (field: string) =>
    query.sort === field ? 'ascending' : query.sort === `-${field}` ? 'descending' : undefined
  const sortHref = (field: string) =>
    listHref({
      sort:
        query.sort === field || (field === 'dateOfProfiling' && query.sort !== '-dateOfProfiling')
          ? `-${field}`
          : field,
    })
  const sortIcon = (field: string) =>
    sortDirection(field) === 'ascending' ? '▴' : sortDirection(field) === 'descending' ? '▾' : '↕'

  return (
    <div className="hub-profiles">
      <header className="hub-heading">
        <div>
          <p className="hub-kicker">{scope}</p>
          <h1>KTL profiles</h1>
          <p>
            {scopedTotal} {scopedTotal === 1 ? 'KTL' : 'KTLs'}. Open a profile to see suggested
            roles and tier fit.{' '}
            <strong>
              <Link href="/ktls?status=review-due">
                {reviewCount} {reviewCount === 1 ? 'review' : 'reviews'} due
              </Link>
              {', '}
              <Link href="/ktls?status=draft">
                {draftCount} {draftCount === 1 ? 'draft' : 'drafts'}
              </Link>
              .
            </strong>
          </p>
        </div>
        <Link className="hub-button" href="/ktls/new">
          <span aria-hidden="true">＋</span> Add KTL
        </Link>
      </header>

      <form action="/ktls" className="hub-directory-tools" key={listHref({})} role="search">
        <label htmlFor="profile-search">Search</label>
        <div className="hub-search-field">
          <input
            id="profile-search"
            type="search"
            name="q"
            defaultValue={query.q}
            placeholder="Name, institution or specialty"
          />
          <button type="submit" aria-label="Search profiles">
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
            >
              <circle cx="10.5" cy="10.5" r="6.5" />
              <path d="m16 16 4 4" />
            </svg>
          </button>
        </div>
        <details
          className="hub-filters"
          open={Boolean(query.market || query.domain || query.tier || query.status)}
        >
          <summary className="hub-button hub-button-outline">
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
            >
              <path d="M3 6h18M6 12h12m-9 6h6" />
            </svg>
            Filters
          </summary>
          <div className="hub-filter-fields">
            <div className="hub-filter-field">
              <label htmlFor="profile-filter-market">Market</label>
              <select id="profile-filter-market" name="market" defaultValue={query.market}>
                <option value="">All markets</option>
                {markets.map(({ id, name }) => (
                  <option key={id} value={id}>
                    {name}
                  </option>
                ))}
              </select>
            </div>
            <div className="hub-filter-field">
              <label htmlFor="profile-filter-domain">Domain</label>
              <select id="profile-filter-domain" name="domain" defaultValue={query.domain}>
                <option value="">All domains</option>
                <option value="gain">GAIN</option>
                <option value="skin">SKIN</option>
                <option value="both">Both</option>
              </select>
            </div>
            <div className="hub-filter-field">
              <label htmlFor="profile-filter-tier">Tier</label>
              <select id="profile-filter-tier" name="tier" defaultValue={query.tier}>
                <option value="">All tiers</option>
                {['lt', 'lmt', 'ascent', 'apex', 'edge'].map((tier) => (
                  <option key={tier} value={tier}>
                    {tier.toUpperCase()}
                  </option>
                ))}
              </select>
            </div>
            <div className="hub-filter-field">
              <label htmlFor="profile-filter-status">Status</label>
              <select id="profile-filter-status" name="status" defaultValue={query.status}>
                <option value="">All statuses</option>
                <option value="not-started">Not started</option>
                <option value="draft">Draft</option>
                <option value="scored">Submitted and scored</option>
                <option value="submitted">Submitted</option>
                <option value="needs-update">Needs update</option>
                <option value="review-due">Review due</option>
              </select>
            </div>
            <div className="hub-filter-field">
              <label htmlFor="profile-filter-sort">Sort by</label>
              <select id="profile-filter-sort" name="sort" defaultValue={query.sort}>
                <option value="name">Name A–Z</option>
                <option value="-name">Name Z–A</option>
                <option value="market">Market</option>
                <option value="domain">Domain</option>
                <option value="tier">Tier</option>
                <option value="profileStatus">Status</option>
                <option value="-dateOfProfiling">Recently profiled</option>
                <option value="dateOfProfiling">Oldest profiling date</option>
              </select>
            </div>
            <button className="hub-button" type="submit">
              Apply
            </button>
            <Link className="hub-text-link" href="/ktls">
              Clear filters
            </Link>
          </div>
        </details>
      </form>
      <details className="hub-scoring-help">
        <summary>
          <span>How “May suit” and strategic importance are worked out</span>
        </summary>
        <p>
          Strategic importance comes from the profile’s influence and advocacy scores. “May suit”
          lists roles where the profile meets the readiness criteria for its current tier.
        </p>
      </details>

      {filtered && (
        <p className="hub-muted hub-match-count">
          {total} matching {total === 1 ? 'profile' : 'profiles'}
        </p>
      )}
      {records.length ? (
        <div
          className="hub-table-scroll"
          role="region"
          aria-label="KTL profiles table"
          tabIndex={0}
        >
          <table className="hub-table">
            <thead>
              <tr>
                <th scope="col" aria-sort={sortDirection('name')}>
                  <Link href={sortHref('name')}>
                    Name <span aria-hidden="true">{sortIcon('name')}</span>
                  </Link>
                </th>
                <th scope="col">Market</th>
                <th scope="col">Domain</th>
                <th scope="col">Tier</th>
                <th scope="col">Strategic importance</th>
                <th scope="col">May suit</th>
                <th scope="col" aria-sort={sortDirection('dateOfProfiling')}>
                  <Link href={sortHref('dateOfProfiling')}>
                    Last profiled <span aria-hidden="true">{sortIcon('dateOfProfiling')}</span>
                  </Link>
                </th>
                <th scope="col">Status</th>
              </tr>
            </thead>
            <tbody>
              {records.map((record) => {
                const { action, roles: qualifiedRoles } = profileResults(record.currentResult)
                const roleLabels = qualifiedRoles.map(
                  (key) => roles[key] ?? suggestedRoles[key].label,
                )
                const hasSubmission = Boolean(record.currentSubmission)
                const market = typeof record.market === 'object' ? record.market?.name : '—'
                const specialty =
                  typeof record.specialty === 'object' ? record.specialty?.label : undefined
                return (
                  <tr key={record.id}>
                    <th scope="row">
                      <Link className="hub-record-link" href={profileHref(record)}>
                        {record.name}
                      </Link>
                      <span className="hub-muted hub-row-detail">
                        {[specialty, record.institution].filter(Boolean).join(' · ')}
                      </span>
                      {duplicateNames.includes(record.name) && (
                        <span className="hub-duplicate">
                          <span aria-hidden="true">ⓘ</span> Same name as another KTL.
                        </span>
                      )}
                    </th>
                    <td>{market}</td>
                    <td>
                      <span className={`hub-chip hub-domain-${record.domain}`}>
                        {record.domain.toUpperCase()}
                      </span>
                    </td>
                    <td>
                      <span className="hub-chip hub-tier">{record.tier.toUpperCase()}</span>
                    </td>
                    <td>
                      {action ? (
                        <span className={`hub-chip hub-action-chip hub-action-${action}`}>
                          {actions[action] ?? labelForKey(action)}
                        </span>
                      ) : (
                        <span className="hub-muted">
                          {hasSubmission ? 'Unavailable' : 'Profile not submitted'}
                        </span>
                      )}
                    </td>
                    <td>
                      {roleLabels.slice(0, 2).join(', ') || '—'}
                      {roleLabels.length > 2 && (
                        <span className="hub-muted" title={roleLabels.slice(2).join(', ')}>
                          {' '}
                          +{roleLabels.length - 2}
                        </span>
                      )}
                    </td>
                    <td className="hub-table-date">
                      {hasSubmission ? (
                        formatProfileDate(record.dateOfProfiling)
                      ) : (
                        <span className="hub-muted">Never</span>
                      )}
                    </td>
                    <td>
                      <KTLProfileStatus
                        status={record.profileStatus}
                        reviewDue={isReviewDue(record, cutoff)}
                      />
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      ) : (
        <section className="hub-panel hub-directory-empty">
          <h2>
            {page > 1
              ? 'No profiles on this page'
              : filtered
                ? 'No matching KTLs'
                : 'No KTL profiles yet'}
          </h2>
          <p className="hub-muted">
            {page > 1
              ? 'Return to the first page to see available profiles.'
              : filtered
                ? 'Adjust your search or filters to see more profiles.'
                : 'Add a KTL to start building your profile directory.'}
          </p>
          {page > 1 ? (
            <Link className="hub-button hub-button-outline" href={listHref({})}>
              First page
            </Link>
          ) : filtered ? (
            <Link className="hub-button hub-button-outline" href="/ktls">
              Clear filters
            </Link>
          ) : (
            <Link className="hub-button" href="/ktls/new">
              Add KTL
            </Link>
          )}
        </section>
      )}

      {pages > 1 && page <= pages && (
        <nav className="hub-pagination" aria-label="KTL profile pages">
          <span>
            Showing {(page - 1) * pageSize + 1}–{Math.min(page * pageSize, total)} of {total}
          </span>
          <div>
            {page > 1 && (
              <Link
                className="hub-button hub-button-outline"
                href={listHref({ page: String(page - 1) })}
              >
                Previous
              </Link>
            )}
            {page < pages && (
              <Link
                className="hub-button hub-button-outline"
                href={listHref({ page: String(page + 1) })}
              >
                Next
              </Link>
            )}
          </div>
        </nav>
      )}
    </div>
  )
}
