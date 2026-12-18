'use client'

import Link from 'next/link'
import { useMemo, useState } from 'react'
import type { Ktl } from '@/payload-types'

type Entry = Ktl & { result: Record<string, any>; marketLabel: string }
const archetypes = ['trainer', 'research', 'digital', 'strategy', 'marketing', 'business']
const names: Record<string, string> = {
  trainer: 'Trainer',
  research: 'Research Partner',
  digital: 'Digital Contributor',
  strategy: 'Strategy Adviser',
  marketing: 'Marketing Partner',
  business: 'Business Adviser',
}
const actions = ['engage', 'activate', 'monitor', 'develop']
const pretty = (value: string) =>
  value.replaceAll('-', ' ').replace(/\b\w/g, (c) => c.toUpperCase())
export function MapExplorer({
  entries,
  markets,
  archetypes: archetypeConfig,
  actions: actionConfig,
  thresholds,
  initialAction,
  initialArchetype,
  initialMarket = '',
}: {
  initialAction: string
  initialArchetype: string
  initialMarket?: string
  entries: Entry[]
  markets: string[]
  archetypes: { key: string; label: string; description: string }[]
  actions: { key: string; label: string; description: string }[]
  thresholds: { influence: number; advocacy: number }
}) {
  const labels = {
    ...names,
    ...Object.fromEntries(archetypeConfig.map((item) => [item.key, item.label])),
  }
  const actionLabels = Object.fromEntries(actionConfig.map((item) => [item.key, item.label]))
  const actionDescriptions = Object.fromEntries(
    actionConfig.map((item) => [item.key, item.description]),
  )
  const [search, setSearch] = useState(''),
    [market, setMarket] = useState(initialMarket),
    [domain, setDomain] = useState(''),
    [tier, setTier] = useState(''),
    [action, setAction] = useState(initialAction),
    [archetype, setArchetype] = useState(initialArchetype)
  const filtered = useMemo(
    () =>
      entries.filter((item) => {
        const query = search.trim().toLocaleLowerCase()
        const role = item.result.archetypes?.[archetype]?.qualifies
        return (
          (!query || item.name.toLocaleLowerCase().includes(query)) &&
          (!market || item.marketLabel === market) &&
          (!domain || item.domain === domain) &&
          (!tier || item.tier === tier) &&
          (!action || item.result.action === action) &&
          (!archetype || role)
        )
      }),
    [entries, search, market, domain, tier, action, archetype],
  )
  const counts = Object.fromEntries(
    actions.map((value) => [value, filtered.filter((item) => item.result.action === value).length]),
  ) as Record<string, number>
  const clear = () => {
    setSearch('')
    setMarket('')
    setDomain('')
    setTier('')
    setAction('')
    setArchetype('')
  }
  return (
    <div className="ktl-stack">
      <header className="ktl-page-heading">
        <div>
          <p className="ktl-eyebrow">NETWORK OVERVIEW</p>
          <h1>KTL Map</h1>
          <p>Explore strategic importance and qualified engagement archetypes.</p>
        </div>
        <span className="ktl-domain-chip">{filtered.length} profiles</span>
      </header>
      <nav className="ktl-map-section-links" aria-label="Map sections">
        <a href="#map-quadrants">Strategic quadrants ↓</a>
        <a href="#map-archetypes">Qualified archetypes ↓</a>
      </nav>
      <section className="ktl-panel ktl-map-filters">
        <label>
          <span>Search by name</span>
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Find a KTL"
          />
        </label>
        <label>
          <span>Market</span>
          <select value={market} onChange={(e) => setMarket(e.target.value)}>
            <option value="">All markets</option>
            {markets.map((name) => (
              <option key={name}>{name}</option>
            ))}
          </select>
        </label>
        <label>
          <span>Domain</span>
          <select value={domain} onChange={(e) => setDomain(e.target.value)}>
            <option value="">All domains</option>
            {['gain', 'skin', 'both'].map((v) => (
              <option key={v} value={v}>
                {v.toUpperCase()}
              </option>
            ))}
          </select>
        </label>
        <label>
          <span>Tier</span>
          <select value={tier} onChange={(e) => setTier(e.target.value)}>
            <option value="">All tiers</option>
            {['lt', 'lmt', 'ascent', 'apex', 'edge'].map((v) => (
              <option key={v} value={v}>
                {v.toUpperCase()}
              </option>
            ))}
          </select>
        </label>
        <label>
          <span>Archetype</span>
          <select value={archetype} onChange={(e) => setArchetype(e.target.value)}>
            <option value="">All archetypes</option>
            {archetypeConfig.map(({ key: v }) => (
              <option key={v} value={v}>
                {labels[v]}
              </option>
            ))}
          </select>
        </label>
        <label>
          <span>Strategic action</span>
          <select value={action} onChange={(e) => setAction(e.target.value)}>
            <option value="">All actions</option>
            {actionConfig.map(({ key }) => (
              <option key={key} value={key}>
                {actionLabels[key] ?? pretty(key)}
              </option>
            ))}
          </select>
        </label>
        <button className="ktl-text-button" onClick={clear}>
          Clear filters
        </button>
      </section>
      <p className="ktl-map-rule-note">
        Quadrants use the current rule thresholds: Influence ≥ {thresholds.influence} and Advocacy ≥{' '}
        {thresholds.advocacy}. Tier filter is provisional and excluded from the PDF MVP scope.
      </p>
      <div className="ktl-map-axis-label">
        HIGH INFLUENCE <span>Strategic importance · influence × advocacy</span>
      </div>
      <section id="map-quadrants" className="ktl-quadrants" aria-label="Strategic importance map">
        {actions.map((key) => {
          const list = filtered
            .filter((item) => item.result.action === key)
            .sort(
              (a, b) =>
                (b.result.totals?.influence ?? 0) +
                (b.result.totals?.advocacy ?? 0) -
                ((a.result.totals?.influence ?? 0) + (a.result.totals?.advocacy ?? 0)),
            )
          return (
            <article className={`ktl-quadrant quadrant-${key}`} key={key}>
              <header>
                <div>
                  <h2>{actionLabels[key] ?? pretty(key)}</h2>
                  <p>
                    {actionDescriptions[key] ??
                      (key === 'activate'
                        ? 'High influence · high advocacy'
                        : key === 'engage'
                          ? 'High influence · lower advocacy'
                          : key === 'develop'
                            ? 'Lower influence · high advocacy'
                            : 'Lower influence · lower advocacy')}
                  </p>
                </div>
                <span>{counts[key]}</span>
              </header>
              <ul>
                {list.length ? (
                  list.map((item) => (
                    <li key={item.id}>
                      <Link href={`/ktls/${item.id}`}>
                        {search.trim() &&
                        item.name.toLowerCase().includes(search.trim().toLowerCase()) ? (
                          <>
                            {item.name.slice(
                              0,
                              item.name.toLowerCase().indexOf(search.trim().toLowerCase()),
                            )}
                            <mark>
                              {item.name.slice(
                                item.name.toLowerCase().indexOf(search.trim().toLowerCase()),
                                item.name.toLowerCase().indexOf(search.trim().toLowerCase()) +
                                  search.trim().length,
                              )}
                            </mark>
                            {item.name.slice(
                              item.name.toLowerCase().indexOf(search.trim().toLowerCase()) +
                                search.trim().length,
                            )}
                          </>
                        ) : (
                          item.name
                        )}
                      </Link>
                      <span>
                        Influence {item.result.totals?.influence ?? 0} · Advocacy{' '}
                        {item.result.totals?.advocacy ?? 0}
                      </span>
                      {item.result.flaggedForReview && <b className="ktl-flag">⚑ Review</b>}
                    </li>
                  ))
                ) : (
                  <li className="ktl-map-empty">No KTLs currently mapped</li>
                )}
              </ul>
            </article>
          )
        })}
      </section>
      <div className="ktl-map-axis-label low">
        LOW INFLUENCE <span>LOW ADVOCACY ← → HIGH ADVOCACY</span>
      </div>
      <section id="map-archetypes" className="ktl-panel ktl-map-archetypes">
        <header>
          <div>
            <p className="ktl-eyebrow">ENGAGEMENT ARCHETYPES</p>
            <h2>Qualified profiles</h2>
          </div>
        </header>
        <div className="ktl-archetype-grid">
          {archetypeConfig.map(({ key: name }) => {
            const list = filtered
              .filter((item) => item.result.archetypes?.[name]?.qualifies)
              .sort(
                (a, b) =>
                  (b.result.archetypes[name].score ?? 0) - (a.result.archetypes[name].score ?? 0),
              )
            return (
              <article className="ktl-archetype-list" key={name}>
                <h3>
                  {labels[name]} <span>{list.length}</span>
                </h3>
                {list.length ? (
                  <ul>
                    {list.map((item) => (
                      <li key={item.id}>
                        <Link href={`/ktls/${item.id}`}>
                          {search.trim() &&
                          item.name.toLowerCase().includes(search.trim().toLowerCase()) ? (
                            <mark>{item.name}</mark>
                          ) : (
                            item.name
                          )}
                        </Link>
                        <span>
                          {item.tier.toUpperCase()} · {item.result.archetypes[name].score} points
                        </span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p>No KTLs currently mapped</p>
                )}
              </article>
            )
          })}
        </div>
      </section>
    </div>
  )
}
