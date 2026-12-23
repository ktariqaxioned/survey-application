'use client'

import Link from 'next/link'
import { useMemo, useState } from 'react'
import { Search, X } from 'lucide-react'
import type { Ktl } from '@/payload-types'
import { roleKeys, tierLabel } from '@/lib/ktl/display'
import {
  groupMapScores,
  mapBounds,
  mapScore,
  quadrantPosition,
  type MapResult,
  type MapScore,
} from './map-data'
import styles from './map.module.css'

type Entry = Pick<Ktl, 'id' | 'name' | 'domain' | 'tier' | 'institution' | 'specialty'> & {
  result: MapResult
  marketLabel: string
}
type Definition = { key: string; label: string; description: string }
type View = 'map' | 'action' | 'role'
const quadrants = ['engage', 'activate', 'monitor', 'develop'] as const
const listOrder = ['activate', 'engage', 'develop', 'monitor'] as const
const descriptions = {
  engage: 'High influence · lower advocacy',
  activate: 'High influence · high advocacy',
  monitor: 'Lower influence · lower advocacy',
  develop: 'Lower influence · high advocacy',
}
const pretty = (value: string) =>
  value.replaceAll('-', ' ').replace(/\b\w/g, (c) => c.toUpperCase())
const views = [
  { key: 'map', label: 'Map' },
  { key: 'action', label: 'List by strategic importance' },
  { key: 'role', label: 'List by role' },
] as const

function ProfileRow({
  item,
  duplicate,
  showScores = false,
  action,
}: {
  item: Entry
  duplicate: boolean
  showScores?: boolean
  action?: string
}) {
  const totals = mapScore(item.result)
  const specialty = typeof item.specialty === 'object' ? item.specialty.label : ''
  return (
    <li className={styles.profile}>
      <Link href={`/ktls/${item.id}`}>{item.name}</Link>
      <span>
        {[tierLabel(item.tier, item.domain), specialty, item.institution, item.marketLabel]
          .filter(Boolean)
          .join(' · ')}
      </span>
      {showScores && totals && (
        <span>
          Influence {totals.influence}
          {item.result.maxima?.influence != null ? `/${item.result.maxima.influence}` : ''} ·
          Advocacy {totals.advocacy}
          {item.result.maxima?.advocacy != null ? `/${item.result.maxima.advocacy}` : ''}
        </span>
      )}
      {(duplicate || item.result.flaggedForReview || action) && (
        <div className={styles.tags}>
          {action && <span>{action}</span>}
          {duplicate && <span>Same name as another KTL</span>}
          {item.result.flaggedForReview && <span>Flagged for review</span>}
        </div>
      )}
    </li>
  )
}

export function MapExplorer({
  entries,
  markets,
  archetypes,
  actions,
  thresholds,
  initialAction,
  initialArchetype,
  initialMarket = '',
  ruleVersion,
}: {
  initialAction: string
  initialArchetype: string
  initialMarket?: string
  entries: Entry[]
  markets: string[]
  archetypes: Definition[]
  actions: Definition[]
  thresholds: MapScore
  ruleVersion?: number
}) {
  const [view, setView] = useState<View>(
    initialArchetype ? 'role' : initialAction ? 'action' : 'map',
  )
  const [moreFilters, setMoreFilters] = useState(Boolean(initialAction))
  const [search, setSearch] = useState('')
  const [market, setMarket] = useState(initialMarket)
  const [domain, setDomain] = useState('')
  const [tier, setTier] = useState('')
  const [action, setAction] = useState(initialAction)
  const [archetype, setArchetype] = useState(initialArchetype)
  const [selected, setSelected] = useState<string | null>(null)
  const roleOrder = new Map<string, number>(roleKeys.map((key, index) => [key, index]))
  const orderedArchetypes = [...archetypes].sort(
    (a, b) => (roleOrder.get(a.key) ?? Infinity) - (roleOrder.get(b.key) ?? Infinity),
  )
  const actionLabel = (key: string) =>
    actions.find((item) => item.key === key)?.label ?? pretty(key)
  const filtered = useMemo(
    () =>
      entries.filter(
        (item) =>
          (!search.trim() || item.name.toLowerCase().includes(search.trim().toLowerCase())) &&
          (!market || item.marketLabel === market) &&
          (!domain || item.domain === domain || (domain !== 'both' && item.domain === 'both')) &&
          (!tier || item.tier === tier) &&
          (!action || item.result.action === action) &&
          (!archetype || item.result.archetypes?.[archetype]?.qualifies === true),
      ),
    [entries, search, market, domain, tier, action, archetype],
  )
  const groups = useMemo(() => groupMapScores(filtered), [filtered])
  const bounds = useMemo(() => mapBounds(entries, thresholds), [entries, thresholds])
  const selectedGroup = groups.find((group) => group.key === selected)
  const missingScores =
    filtered.length - groups.reduce((total, group) => total + group.entries.length, 0)
  const duplicateNames = useMemo(() => {
    const counts = new Map<string, number>()
    for (const entry of entries) {
      const name = entry.name.trim().toLowerCase()
      counts.set(name, (counts.get(name) ?? 0) + 1)
    }
    return counts
  }, [entries])
  const duplicate = (item: Entry) => (duplicateNames.get(item.name.trim().toLowerCase()) ?? 0) > 1
  const clear = () => {
    setSearch('')
    setMarket('')
    setDomain('')
    setTier('')
    setAction('')
    setArchetype('')
    setSelected(null)
  }
  const change = (setter: (value: string) => void, value: string) => {
    setter(value)
    setSelected(null)
  }

  return (
    <div className={`ktl-stack ${styles.root}`}>
      <header className={styles.heading}>
        <p className={styles.kicker}>{market || 'All markets'}</p>
        <h1>KTL map</h1>
        <p>
          Where each KTL sits on influence and advocacy, and who may suit each role. A decision aid,
          not a label.
        </p>
      </header>
      <section className={styles.filters} aria-label="Map filters">
        <label>
          <span>Domain</span>
          <select value={domain} onChange={(e) => change(setDomain, e.target.value)}>
            <option value="">All</option>
            {['gain', 'skin', 'both'].map((key) => (
              <option key={key} value={key}>
                {key.toUpperCase()}
              </option>
            ))}
          </select>
        </label>
        <label>
          <span>Market</span>
          <select value={market} onChange={(e) => change(setMarket, e.target.value)}>
            <option value="">All</option>
            {markets.map((name) => (
              <option key={name}>{name}</option>
            ))}
          </select>
        </label>
        <label>
          <span>Current tier</span>
          <select value={tier} onChange={(e) => change(setTier, e.target.value)}>
            <option value="">All</option>
            {['lt', 'lmt', 'ascent', 'apex', 'edge'].map((key) => (
              <option key={key} value={key}>
                {key.toUpperCase()}
              </option>
            ))}
          </select>
        </label>
        <label>
          <span>May suit role</span>
          <select value={archetype} onChange={(e) => change(setArchetype, e.target.value)}>
            <option value="">All</option>
            {orderedArchetypes.map(({ key, label }) => (
              <option key={key} value={key}>
                {label}
              </option>
            ))}
          </select>
        </label>
        <button
          type="button"
          className={styles.moreButton}
          aria-expanded={moreFilters}
          onClick={() => setMoreFilters(!moreFilters)}
        >
          {moreFilters ? 'Fewer filters' : `More filters${search || action ? ' •' : ''}`}
        </button>
        <button
          type="button"
          className={styles.clearButton}
          onClick={clear}
          disabled={!search && !market && !domain && !tier && !action && !archetype}
        >
          Clear filters
        </button>
        {moreFilters && (
          <div className={styles.extraFilters}>
            <label>
              <span>Search by name</span>
              <div className={styles.search}>
                <Search size={16} aria-hidden="true" />
                <input
                  value={search}
                  onChange={(e) => change(setSearch, e.target.value)}
                  placeholder="Find a KTL"
                />
              </div>
            </label>
            <label>
              <span>Strategic action</span>
              <select value={action} onChange={(e) => change(setAction, e.target.value)}>
                <option value="">All</option>
                {actions.map(({ key, label }) => (
                  <option key={key} value={key}>
                    {label}
                  </option>
                ))}
              </select>
            </label>
          </div>
        )}
      </section>
      <nav className={styles.views} aria-label="Map views">
        {views.map(({ key, label }) => (
          <button type="button" key={key} aria-pressed={view === key} onClick={() => setView(key)}>
            {label}
          </button>
        ))}
      </nav>
      {view === 'map' ? (
        <div className={styles.mapLayout}>
          <section className={styles.chartCard} aria-label="Influence by advocacy map">
            <div className={styles.chart}>
              <div className={styles.yTitle}>Influence ↑</div>
              <div className={styles.plot}>
                <div className={styles.quadrants} aria-hidden="true">
                  {quadrants.map((key) => (
                    <div key={key} className={styles[key]}>
                      <div className={styles.quadrantLabel}>
                        <h2>{actionLabel(key)}</h2>
                        <p>{descriptions[key]}</p>
                      </div>
                    </div>
                  ))}
                </div>
                <div className={styles.verticalLine} />
                <div className={styles.horizontalLine} />
                {groups.map((group) => {
                  const domainSet = new Set(group.entries.map((item) => item.domain))
                  const markerDomain = domainSet.size === 1 ? group.entries[0].domain : 'both'
                  const isGroup = group.entries.length > 1
                  const label = `${isGroup ? `${group.entries.length} KTLs: ` : ''}${group.entries.map((item) => item.name).join(', ')}. Influence ${group.score.influence}, advocacy ${group.score.advocacy}`
                  return (
                    <button
                      type="button"
                      key={group.key}
                      className={`${styles.marker} ${styles[markerDomain]} ${isGroup ? styles.cluster : ''}`}
                      style={{
                        left: `${quadrantPosition(group.score.advocacy, thresholds.advocacy, bounds.advocacy)}%`,
                        bottom: `${quadrantPosition(group.score.influence, thresholds.influence, bounds.influence, 15)}%`,
                      }}
                      aria-label={label}
                      title={label}
                      aria-pressed={selected === group.key}
                      onClick={() => setSelected(selected === group.key ? null : group.key)}
                    >
                      {isGroup ? group.entries.length : ''}
                    </button>
                  )
                })}
                {!groups.length && (
                  <div className={styles.emptyPlot}>No scored profiles match the filters.</div>
                )}
              </div>
              <div className={styles.xTitle}>Advocacy →</div>
            </div>
            {missingScores > 0 && (
              <p className={styles.note}>
                {missingScores} profiles have no valid scores and are not plotted.
              </p>
            )}
          </section>
          <aside className={styles.sidebar}>
            <section className={styles.selection} aria-live="polite">
              {selectedGroup ? (
                <>
                  <header>
                    <h2>
                      {selectedGroup.entries.length === 1
                        ? 'Selected KTL'
                        : `${selectedGroup.entries.length} KTLs at this point`}
                    </h2>
                    <button
                      type="button"
                      className={styles.dismiss}
                      aria-label="Clear selection"
                      onClick={() => setSelected(null)}
                    >
                      <X size={18} />
                    </button>
                  </header>
                  <ul>
                    {selectedGroup.entries.map((item) => (
                      <ProfileRow
                        key={item.id}
                        item={item}
                        duplicate={duplicate(item)}
                        showScores
                        action={item.result.action ? actionLabel(item.result.action) : undefined}
                      />
                    ))}
                  </ul>
                </>
              ) : (
                <>
                  <h2 className={styles.kicker}>How to read it</h2>
                  <p>Each marker is a KTL. Select one to see who it is.</p>
                  <div className={styles.legend}>
                    <span>
                      <i className={styles.gain} /> GAIN
                    </span>
                    <span>
                      <i className={styles.skin} /> SKIN
                    </span>
                    {entries.some((entry) => entry.domain === 'both') && (
                      <span>
                        <i className={styles.both} /> BOTH
                      </span>
                    )}
                  </div>
                  <div className={styles.groupHelp}>
                    <i className={styles.legendCluster}>2</i>
                    <p>
                      <strong>Group:</strong> several KTLs with the same scores. Select it to see
                      who they are.
                    </p>
                  </div>
                </>
              )}
            </section>
            <section className={styles.summary}>
              <h2 className={styles.kicker}>{filtered.length} KTLs</h2>
              {listOrder.map((key) => (
                <button
                  type="button"
                  key={key}
                  aria-pressed={action === key}
                  onClick={() => change(setAction, action === key ? '' : key)}
                >
                  <span className={styles[key]}>{actionLabel(key)}</span>
                  <strong>{filtered.filter((item) => item.result.action === key).length}</strong>
                </button>
              ))}
              <p className={styles.note}>
                Cut-offs: Influence ≥ {thresholds.influence}, Advocacy ≥ {thresholds.advocacy}.
                {ruleVersion != null ? ` Rules v${ruleVersion}.` : ''} Each half is scaled to its
                score range; select a marker for exact scores.
              </p>
            </section>
          </aside>
        </div>
      ) : (
        <section
          className={`${styles.listGrid} ${view === 'action' ? styles.actionGrid : styles.roleGrid}`}
          aria-label={view === 'action' ? 'List by strategic importance' : 'List by role'}
        >
          {(view === 'action'
            ? listOrder.map((key) => ({
                key,
                label: actionLabel(key),
                description:
                  actions.find((item) => item.key === key)?.description ?? descriptions[key],
              }))
            : orderedArchetypes
          ).map(({ key, label, description }) => {
            const list = filtered
              .filter((item) =>
                view === 'action'
                  ? item.result.action === key
                  : item.result.archetypes?.[key]?.qualifies,
              )
              .sort((a, b) =>
                view === 'action'
                  ? (b.result.totals?.influence ?? 0) +
                    (b.result.totals?.advocacy ?? 0) -
                    ((a.result.totals?.influence ?? 0) + (a.result.totals?.advocacy ?? 0))
                  : (b.result.archetypes?.[key]?.score ?? 0) -
                    (a.result.archetypes?.[key]?.score ?? 0),
              )
            return (
              <article key={key} className={styles.listCard}>
                <header>
                  <h2>{label}</h2>
                  <p>
                    {description}
                    {view === 'role' && ` ${list.length} meet or exceed the baseline.`}
                  </p>
                </header>
                {list.length ? (
                  <ul>
                    {list.map((item) => (
                      <ProfileRow key={item.id} item={item} duplicate={duplicate(item)} />
                    ))}
                  </ul>
                ) : (
                  <p className={styles.emptyList}>No matching KTLs</p>
                )}
              </article>
            )
          })}
        </section>
      )}
    </div>
  )
}
