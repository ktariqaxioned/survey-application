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
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { NativeSelect } from '@/components/ui/native-select'
import { cn } from '@/lib/utils'
import { quadrantColors, markerColors, mapPanel } from './map-styles'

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
    <li className="grid gap-1 border-b py-2 last:border-b-0 [&>a]:font-semibold [&>a]:hover:underline [&>span]:text-xs [&>span]:text-muted-foreground">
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
        <div className="flex flex-wrap gap-1.5 text-xs italic">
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
    <div className="@container grid min-w-0 gap-5">
      <header className="space-y-1.5 [&>h1]:font-serif [&>h1]:text-4xl [&>h1]:tracking-tight [&>p:last-child]:text-sm [&>p:last-child]:text-muted-foreground">
        <p className="text-xs font-bold tracking-widest text-muted-foreground uppercase">
          {market || 'All markets'}
        </p>
        <h1>KTL map</h1>
        <p>
          Where each KTL sits on influence and advocacy, and who may suit each role. A decision aid,
          not a label.
        </p>
      </header>
      <section
        className="flex flex-wrap items-end gap-3 [&_label]:grid [&_label]:min-w-0 [&_label]:flex-[1_1_130px] [&_label]:gap-1.5 [&_label]:text-xs [&_label]:font-semibold [&_select]:h-10 [&_select]:w-full [&_select]:rounded-none [&_select]:border [&_select]:border-input [&_select]:bg-card [&_select]:px-2 [&_select]:text-sm [&_select]:font-normal"
        aria-label="Map filters"
      >
        <label>
          <span>Domain</span>
          <NativeSelect
            className="rounded-none"
            value={domain}
            onChange={(e) => change(setDomain, e.target.value)}
          >
            <option value="">All</option>
            {['gain', 'skin', 'both'].map((key) => (
              <option key={key} value={key}>
                {key.toUpperCase()}
              </option>
            ))}
          </NativeSelect>
        </label>
        <label>
          <span>Market</span>
          <NativeSelect
            className="rounded-none"
            value={market}
            onChange={(e) => change(setMarket, e.target.value)}
          >
            <option value="">All</option>
            {markets.map((name) => (
              <option key={name}>{name}</option>
            ))}
          </NativeSelect>
        </label>
        <label>
          <span>Current tier</span>
          <NativeSelect
            className="rounded-none"
            value={tier}
            onChange={(e) => change(setTier, e.target.value)}
          >
            <option value="">All</option>
            {['lt', 'lmt', 'ascent', 'apex', 'edge'].map((key) => (
              <option key={key} value={key}>
                {key.toUpperCase()}
              </option>
            ))}
          </NativeSelect>
        </label>
        <label>
          <span>May suit role</span>
          <NativeSelect
            className="rounded-none"
            value={archetype}
            onChange={(e) => change(setArchetype, e.target.value)}
          >
            <option value="">All</option>
            {orderedArchetypes.map(({ key, label }) => (
              <option key={key} value={key}>
                {label}
              </option>
            ))}
          </NativeSelect>
        </label>
        <Button
          variant="ghost"
          type="button"
          className="h-10 rounded-none text-xs underline underline-offset-4"
          aria-expanded={moreFilters}
          onClick={() => setMoreFilters(!moreFilters)}
        >
          {moreFilters ? 'Fewer filters' : `More filters${search || action ? ' •' : ''}`}
        </Button>
        <Button
          variant="ghost"
          type="button"
          className="h-10 rounded-none text-xs underline underline-offset-4"
          onClick={clear}
          disabled={!search && !market && !domain && !tier && !action && !archetype}
        >
          Clear filters
        </Button>
        {moreFilters && (
          <div className="flex basis-full flex-wrap gap-3">
            <label>
              <span>Search by name</span>
              <div className="relative flex items-center [&>svg]:pointer-events-none [&>svg]:absolute [&>svg]:left-2 [&>svg]:text-muted-foreground">
                <Search size={16} aria-hidden="true" />
                <Input
                  className="h-10 rounded-none pl-8"
                  value={search}
                  onChange={(e) => change(setSearch, e.target.value)}
                  placeholder="Find a KTL"
                />
              </div>
            </label>
            <label>
              <span>Strategic action</span>
              <NativeSelect
                className="rounded-none"
                value={action}
                onChange={(e) => change(setAction, e.target.value)}
              >
                <option value="">All</option>
                {actions.map(({ key, label }) => (
                  <option key={key} value={key}>
                    {label}
                  </option>
                ))}
              </NativeSelect>
            </label>
          </div>
        )}
      </section>
      <nav
        className="flex flex-wrap border-b [&>button]:-mb-px [&>button]:rounded-none [&>button]:border-b-2 [&>button]:border-transparent [&>button]:px-3 [&>button]:py-3 [&>button]:text-xs [&>button]:font-semibold [&>button]:uppercase [&>button]:hover:bg-accent [&>button]:aria-pressed:border-primary"
        aria-label="Map views"
      >
        {views.map(({ key, label }) => (
          <button type="button" key={key} aria-pressed={view === key} onClick={() => setView(key)}>
            {label}
          </button>
        ))}
      </nav>
      {view === 'map' ? (
        <div className="grid items-start gap-5 @min-[920px]:grid-cols-[minmax(0,2.7fr)_minmax(0,1fr)]">
          <Card
            className="min-w-0 rounded-none border bg-card p-3 ring-0 sm:p-5"
            role="region"
            aria-label="Influence by advocacy map"
          >
            <div className="grid grid-cols-[21px_minmax(0,1fr)] grid-rows-[auto_29px] @min-[560px]:grid-cols-[42px_minmax(0,1fr)]">
              <div className="self-center justify-self-start rotate-180 text-xs font-bold tracking-wider text-muted-foreground uppercase [writing-mode:vertical-rl]">
                Influence ↑
              </div>
              <div className="relative isolate aspect-[4/3] min-h-[300px] border-b border-l border-zinc-500 bg-card @min-[560px]:min-h-[340px]">
                <div
                  className="absolute inset-0 grid grid-cols-2 grid-rows-2 overflow-hidden [&>div]:relative [&>div]:min-h-0 [&>div]:min-w-0 [&>div]:overflow-hidden [&>div]:border-t-[6px] [&>div]:border-[color:var(--quadrant)] [&>div:nth-child(n+3)]:border-t-0 [&>div:nth-child(n+3)]:border-b-[6px]"
                  aria-hidden="true"
                >
                  {quadrants.map((key) => (
                    <div key={key} className={quadrantColors[key]}>
                      <div
                        className={cn(
                          'pointer-events-none absolute inset-x-2.5 top-2.5 [&>h2]:font-serif [&>h2]:text-sm [&>h2]:uppercase [&>p]:text-[10px] [&>p]:leading-snug @min-[560px]:[&>h2]:text-lg @min-[560px]:[&>p]:text-xs',
                          (key === 'activate' || key === 'develop') && 'text-right',
                          (key === 'monitor' || key === 'develop') && 'top-auto bottom-2.5',
                        )}
                      >
                        <h2>{actionLabel(key)}</h2>
                        <p>{descriptions[key]}</p>
                      </div>
                    </div>
                  ))}
                </div>
                <div className="pointer-events-none absolute inset-y-0 left-1/2 z-[1] border-l border-dashed border-zinc-500" />
                <div className="pointer-events-none absolute inset-x-0 top-1/2 z-[1] border-t border-dashed border-zinc-500" />
                {groups.map((group) => {
                  const domainSet = new Set(group.entries.map((item) => item.domain))
                  const markerDomain = domainSet.size === 1 ? group.entries[0].domain : 'both'
                  const isGroup = group.entries.length > 1
                  const label = `${isGroup ? `${group.entries.length} KTLs: ` : ''}${group.entries.map((item) => item.name).join(', ')}. Influence ${group.score.influence}, advocacy ${group.score.advocacy}`
                  return (
                    <button
                      type="button"
                      key={group.key}
                      className={cn(
                        'absolute z-[2] -translate-x-1/2 translate-y-1/2 cursor-pointer border-2 hover:z-[4] hover:ring-2 hover:ring-ring focus-visible:z-[4] focus-visible:ring-2 aria-pressed:z-[4] aria-pressed:ring-2 aria-pressed:ring-ring',
                        isGroup
                          ? 'size-7 rounded-full border-foreground bg-card text-xs font-bold'
                          : cn(
                              'size-[15px] border-white ring-1 ring-zinc-500',
                              markerColors[markerDomain],
                            ),
                      )}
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
                  <div className="pointer-events-none absolute inset-0 grid place-items-center p-3 text-center text-sm text-muted-foreground">
                    No scored profiles match the filters.
                  </div>
                )}
              </div>
              <div className="col-start-2 self-center text-center text-xs font-bold tracking-wider text-muted-foreground uppercase">
                Advocacy →
              </div>
            </div>
            {missingScores > 0 && (
              <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
                {missingScores} profiles have no valid scores and are not plotted.
              </p>
            )}
          </Card>
          <aside className="grid min-w-0 gap-3 @min-[560px]:grid-cols-2 @min-[920px]:grid-cols-1">
            <section
              className={cn(
                mapPanel,
                '[&_header]:flex [&_header]:items-center [&_header]:justify-between [&_header]:gap-2 [&_header>h2]:font-serif [&_header>h2]:text-xl [&_p]:text-sm [&_p]:leading-relaxed',
              )}
              aria-live="polite"
            >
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
                      className="grid size-8 place-items-center rounded-none"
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
                  <h2 className="text-xs font-bold tracking-widest text-muted-foreground uppercase">
                    How to read it
                  </h2>
                  <p>Each marker is a KTL. Select one to see who it is.</p>
                  <div className="flex flex-wrap items-center gap-3 text-sm [&>span]:inline-flex [&>span]:items-center [&>span]:gap-1.5 [&_i]:inline-block [&_i]:size-2.5">
                    <span>
                      <i className={markerColors.gain} /> GAIN
                    </span>
                    <span>
                      <i className={markerColors.skin} /> SKIN
                    </span>
                    {entries.some((entry) => entry.domain === 'both') && (
                      <span>
                        <i className={markerColors.both} /> BOTH
                      </span>
                    )}
                  </div>
                  <div className="flex items-start gap-2.5 [&>p]:text-xs">
                    <i className="inline-grid size-6 shrink-0 place-items-center rounded-full border-2 border-foreground text-xs font-bold not-italic">
                      2
                    </i>
                    <p>
                      <strong>Group:</strong> several KTLs with the same scores. Select it to see
                      who they are.
                    </p>
                  </div>
                </>
              )}
            </section>
            <section
              className={cn(
                mapPanel,
                'gap-2 [&>button]:flex [&>button]:w-full [&>button]:items-center [&>button]:justify-between [&>button]:gap-2 [&>button]:border-b [&>button]:py-2 [&>button]:text-sm [&>button]:hover:bg-accent [&>button]:aria-pressed:font-bold [&>button>span]:bg-[var(--quadrant)] [&>button>span]:px-2 [&>button>span]:py-1 [&>button>span]:text-xs',
              )}
            >
              <h2 className="text-xs font-bold tracking-widest text-muted-foreground uppercase">
                {filtered.length} KTLs
              </h2>
              {listOrder.map((key) => (
                <button
                  type="button"
                  key={key}
                  aria-pressed={action === key}
                  onClick={() => change(setAction, action === key ? '' : key)}
                >
                  <span className={quadrantColors[key]}>{actionLabel(key)}</span>
                  <strong>{filtered.filter((item) => item.result.action === key).length}</strong>
                </button>
              ))}
              <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
                Cut-offs: Influence ≥ {thresholds.influence}, Advocacy ≥ {thresholds.advocacy}.
                {ruleVersion != null ? ` Rules v${ruleVersion}.` : ''} Each half is scaled to its
                score range; select a marker for exact scores.
              </p>
            </section>
          </aside>
        </div>
      ) : (
        <section
          className={cn(
            'grid gap-5 @min-[560px]:grid-cols-2',
            view === 'action' ? '@min-[920px]:grid-cols-4' : '@min-[920px]:grid-cols-3',
          )}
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
              <Card
                key={key}
                className="min-w-0 gap-3 rounded-none border bg-card p-4 ring-0 sm:p-6 [&_header>h2]:font-serif [&_header>h2]:text-lg [&_header>h2]:uppercase [&_header>p]:mt-2 [&_header>p]:text-sm [&_header>p]:text-muted-foreground"
              >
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
                  <p className="text-sm text-muted-foreground">No matching KTLs</p>
                )}
              </Card>
            )
          })}
        </section>
      )}
    </div>
  )
}
