'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import type { Ktl, KtlMarket } from '@/payload-types'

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
  page,
  pages,
  markets,
  canAdd,
  query,
}: {
  records: Ktl[]
  total: number
  page: number
  pages: number
  markets: KtlMarket[]
  canAdd: boolean
  query: Query
}) {
  const router = useRouter()
  function change(key: string, value: string) {
    const next = new URLSearchParams()
    Object.entries({ ...query, [key]: value }).forEach(([name, item]) => {
      if (item && name !== 'page') next.set(name, item)
    })
    router.push(`/ktls?${next.toString()}`)
  }
  const label = (value: string) =>
    value.replaceAll('-', ' ').replace(/\b\w/g, (letter) => letter.toUpperCase())
  return (
    <div className="ktl-stack">
      <header className="ktl-page-heading">
        <div>
          <p className="ktl-eyebrow">KTL EXCELLENCE HUB</p>
          <h1>Key Thought Leaders</h1>
          <p>Find a profile, review its status, or continue an assessment.</p>
        </div>
        {canAdd && (
          <Link className="ktl-button ktl-button-primary" href="/ktls/new">
            Add KTL <span aria-hidden="true">＋</span>
          </Link>
        )}
      </header>
      <section className="ktl-panel ktl-filter-panel" aria-label="Search and filter KTLs">
        <label className="ktl-search">
          <span>Search</span>
          <input
            type="search"
            value={query.q}
            onChange={(event) => change('q', event.target.value)}
            placeholder="Name or institution"
          />
        </label>
        <label>
          <span>Market</span>
          <select value={query.market} onChange={(event) => change('market', event.target.value)}>
            <option value="">All markets</option>
            {markets.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name}
              </option>
            ))}
          </select>
        </label>
        <label>
          <span>Domain</span>
          <select value={query.domain} onChange={(event) => change('domain', event.target.value)}>
            <option value="">All domains</option>
            <option value="gain">GAIN</option>
            <option value="skin">SKIN</option>
            <option value="both">Both</option>
          </select>
        </label>
        <label>
          <span>Tier</span>
          <select value={query.tier} onChange={(event) => change('tier', event.target.value)}>
            <option value="">All tiers</option>
            {['lt', 'lmt', 'ascent', 'apex', 'edge'].map((tier) => (
              <option key={tier} value={tier}>
                {label(tier)}
              </option>
            ))}
          </select>
        </label>
        <label>
          <span>Profile status</span>
          <select value={query.status} onChange={(event) => change('status', event.target.value)}>
            <option value="">All statuses</option>
            {['not-started', 'draft', 'submitted', 'needs-update'].map((status) => (
              <option key={status} value={status}>
                {label(status)}
              </option>
            ))}
          </select>
        </label>
        <label>
          <span>Sort by</span>
          <select value={query.sort} onChange={(event) => change('sort', event.target.value)}>
            <option value="name">Name A–Z</option>
            <option value="-name">Name Z–A</option>
            <option value="market">Market</option>
            <option value="tier">Tier</option>
            <option value="-dateOfProfiling">Recently profiled</option>
          </select>
        </label>
        <button type="button" className="ktl-text-button" onClick={() => router.push('/ktls')}>
          Clear filters
        </button>
      </section>
      <div className="ktl-list-summary">
        <p>
          <strong>{total}</strong> {total === 1 ? 'KTL' : 'KTLs'} found
        </p>
        <p>
          Showing {total ? (page - 1) * 25 + 1 : 0}–{Math.min(page * 25, total)} of {total}
        </p>
      </div>
      {records.length ? (
        <div className="ktl-table-wrap">
          <table className="ktl-table">
            <thead>
              <tr>
                <th>KTL</th>
                <th>Specialty</th>
                <th>Market</th>
                <th>Domain</th>
                <th>Tier</th>
                <th>Profile status</th>
                <th>Date profiled</th>
                <th>
                  <span className="sr-only">Open profile</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {records.map((record) => {
                const market = typeof record.market === 'object' ? record.market.name : '—'
                const specialty =
                  typeof record.specialty === 'object' ? record.specialty.label : '—'
                const action =
                  record.profileStatus === 'submitted' || record.profileStatus === 'needs-update'
                    ? `/ktls/${record.id}`
                    : `/ktls/${record.id}/profile`
                return (
                  <tr key={record.id}>
                    <td>
                      <Link className="ktl-record-link" href={action}>
                        {record.name}
                      </Link>
                      {record.institution && (
                        <span className="ktl-subline">{record.institution}</span>
                      )}
                    </td>
                    <td>{specialty}</td>
                    <td>{market}</td>
                    <td>{record.domain.toUpperCase()}</td>
                    <td>{record.tier.toUpperCase()}</td>
                    <td>
                      <span className={`ktl-status ktl-status-${record.profileStatus}`}>
                        {label(record.profileStatus)}
                      </span>
                      {record.profileStatus === 'needs-update' && (
                        <span className="ktl-subline">New information required</span>
                      )}
                    </td>
                    <td>{new Date(record.dateOfProfiling).toLocaleDateString()}</td>
                    <td>
                      <Link className="ktl-row-action" href={action}>
                        Open <span aria-hidden="true">→</span>
                      </Link>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      ) : (
        <section className="ktl-empty">
          <span className="ktl-empty-icon" aria-hidden="true">
            ⌕
          </span>
          <h2>
            {query.q || query.market || query.domain || query.tier || query.status
              ? 'No matching KTLs'
              : 'Your KTL list is ready'}
          </h2>
          <p>
            {query.q || query.market || query.domain || query.tier || query.status
              ? 'Adjust or clear your filters to see more profiles.'
              : 'There are no KTL profiles in your assigned markets yet.'}
          </p>
          {canAdd && (
            <Link className="ktl-button ktl-button-primary" href="/ktls/new">
              Add the first KTL
            </Link>
          )}
        </section>
      )}
      {pages > 1 && (
        <nav className="ktl-pagination" aria-label="KTL list pages">
          <span>
            Page {page} of {pages}
          </span>
          <div>
            <button
              className="ktl-button ktl-button-secondary"
              disabled={page <= 1}
              onClick={() => change('page', String(page - 1))}
            >
              Previous
            </button>
            <button
              className="ktl-button ktl-button-secondary"
              disabled={page >= pages}
              onClick={() => change('page', String(page + 1))}
            >
              Next
            </button>
          </div>
        </nav>
      )}
    </div>
  )
}
