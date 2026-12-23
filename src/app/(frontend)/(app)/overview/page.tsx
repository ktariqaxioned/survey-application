import { getOverviewData } from '@/data/queries/overview'
import Link from 'next/link'
import { ChevronRight, Plus } from 'lucide-react'

import {
  OverviewList,
  OverviewListItem,
  OverviewMetricCard,
  OverviewPanel,
  StrategyCard,
} from '@/components/ktl/OverviewCards'
import { buttonVariants } from '@/components/ui/button'
import { cn } from '@/lib/utils'

import { OverviewMarketSelect } from '@/components/OverviewMarketSelect'
import { KTLProfileStatus } from '@/components/KTLProfileStatus'
import { requireUser } from '@/lib/auth/requireUser'
import {
  actionKeys,
  formatProfileDate,
  labelForKey,
  profileHref,
  profileResults,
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

  const { markets, homeMarket, selected, selectedMarket, scored, reviews, drafts, openUpdates, recent, actions, archetypes } = await getOverviewData(user, await searchParams)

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

  const metrics = [
    {
      label: 'Active profiles',
      count: scored.totalDocs,
      description: 'Submitted and scored',
      href: listHref(selected, { status: 'scored' }),
    },
    {
      label: 'Ready to activate',
      count: readyToActivate,
      description: 'High influence and advocacy',
      href: mapHref(selectedMarket?.name, { action: 'activate' }),
    },
    {
      label: 'Reviews due',
      count: reviews.totalDocs,
      description: 'Profiled more than 12 months ago',
      href: listHref(selected, { status: 'review-due' }),
    },
    {
      label: 'Drafts',
      count: drafts.totalDocs,
      description: 'Not submitted yet',
      href: listHref(selected, { status: 'draft' }),
    },
  ]

  return (
    <div className="grid min-w-0 gap-5">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0 space-y-1.5">
          <p className="text-xs font-bold tracking-widest text-muted-foreground uppercase">
            {selectedMarket?.name ?? 'All markets'}
          </p>
          <h1 className="font-serif text-4xl tracking-tight lg:text-[42px]">Overview</h1>
          <p className="text-sm text-muted-foreground">
            {atHome ? 'Your market at a glance. ' : 'KTL network at a glance. '}
            Select any number to see who is behind it.
          </p>
          {atHome ? (
            <p className="text-sm">
              Showing <strong>{selectedMarket?.name}</strong>, your market.
            </p>
          ) : marketOptions.length > 0 ? (
            <OverviewMarketSelect
              markets={marketOptions}
              value={selected ? String(selected) : ''}
            />
          ) : null}
        </div>
        <div className="flex flex-wrap gap-2.5">
          <Link
            className={cn(
              buttonVariants({ variant: 'outline', size: 'lg' }),
              'h-10 rounded-none px-5 text-xs font-bold tracking-wider uppercase',
            )}
            href={mapHref(selectedMarket?.name)}
          >
            Explore the map
          </Link>
          <Link
            className={cn(
              buttonVariants({ size: 'lg' }),
              'h-10 rounded-none px-5 text-xs font-bold tracking-wider uppercase',
            )}
            href="/ktls/new"
          >
            <Plus aria-hidden="true" /> Add a KTL
          </Link>
        </div>
      </header>

      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4 xl:gap-5">
        {metrics.map((metric) => (
          <OverviewMetricCard key={metric.label} {...metric} />
        ))}
      </div>

      <div className="grid gap-5 xl:grid-cols-2">
        <OverviewPanel
          id="strategy-heading"
          title="Strategic importance"
          action={
            <Link
              className="text-sm underline underline-offset-4 hover:text-primary"
              href={mapHref(selectedMarket?.name)}
            >
              Open the map
            </Link>
          }
        >
          <div className="grid grid-cols-2">
            {actionKeys.map((key) => (
              <StrategyCard
                key={key}
                action={key}
                href={mapHref(selectedMarket?.name, { action: key })}
                label={actionConfig.get(key)?.label ?? labelForKey(key)}
                count={results.filter((result) => result.action === key).length}
                description={actionConfig.get(key)?.description ?? strategicActions[key]}
              />
            ))}
          </div>
          <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
            Influence up, advocacy across. A discussion aid, not a label. Sample cut-offs until the
            rules workshop.
          </p>
        </OverviewPanel>

        <OverviewPanel id="attention-heading" title="Needs your attention">
          {attention.length ? (
            <OverviewList>
              {attention.map(({ record, detail, label, reviewDue, editing, status }) => (
                <OverviewListItem key={`${record.id}-${label}`}>
                  <div>
                    <Link className="font-semibold hover:underline" href={profileHref(record)}>
                      {record.name}
                    </Link>
                    {detail && <p className="text-xs text-muted-foreground sm:text-sm">{detail}</p>}
                  </div>
                  <Link
                    className={cn(
                      buttonVariants({ variant: 'outline' }),
                      'h-auto rounded-none px-2 py-2 text-xs sm:text-sm',
                    )}
                    href={
                      reviewDue
                        ? listHref(selected, { status: 'review-due' })
                        : editing
                          ? profileHref(record)
                          : listHref(selected, { status: 'draft' })
                    }
                    aria-label={
                      editing ? `View ${record.name}: ${label}` : `Show all KTLs: ${label}`
                    }
                  >
                    <KTLProfileStatus
                      status={status}
                      reviewDue={reviewDue}
                      editing={editing}
                      label={label}
                    />
                    <ChevronRight aria-hidden="true" className="size-3" />
                  </Link>
                </OverviewListItem>
              ))}
            </OverviewList>
          ) : (
            <p className="text-sm text-muted-foreground">Nothing needs you right now.</p>
          )}
          {reviews.totalDocs > reviews.docs.length && (
            <Link
              className="mt-3 mr-3 inline-block text-sm underline underline-offset-4"
              href={listHref(selected, { status: 'review-due' })}
            >
              View all reviews due
            </Link>
          )}
          {drafts.totalDocs > drafts.docs.length && (
            <Link
              className="mt-3 inline-block text-sm underline underline-offset-4"
              href={listHref(selected, { status: 'draft' })}
            >
              View all drafts
            </Link>
          )}
        </OverviewPanel>

        <OverviewPanel id="roles-heading" title="Roles KTLs may suit">
          <OverviewList>
            {roleKeys.map((key) => {
              const role = roleConfig.get(key) ?? suggestedRoles[key]
              const count = results.filter((result) => result.roles.includes(key)).length
              return (
                <OverviewListItem key={key}>
                  <div>
                    <p>{role.label}</p>
                    <p className="text-sm text-muted-foreground">{role.description}</p>
                  </div>
                  <Link
                    className="shrink-0 text-sm underline underline-offset-4 hover:text-primary"
                    href={mapHref(selectedMarket?.name, { archetype: key })}
                    aria-label={`${count} KTLs may suit ${role.label}. Show them`}
                  >
                    {count} {count === 1 ? 'KTL' : 'KTLs'}
                  </Link>
                </OverviewListItem>
              )
            })}
          </OverviewList>
        </OverviewPanel>

        <OverviewPanel id="recent-heading" title="Recently updated">
          {recent.docs.length ? (
            <OverviewList>
              {recent.docs.map((record) => (
                <OverviewListItem key={record.id}>
                  <div>
                    <Link className="font-semibold hover:underline" href={profileHref(record)}>
                      {record.name}
                    </Link>
                    <p className="text-sm text-muted-foreground">
                      {[
                        typeof record.specialty === 'object' && record.specialty?.label,
                        record.institution,
                        typeof record.market === 'object' && record.market?.name,
                      ]
                        .filter(Boolean)
                        .join(' · ')}
                    </p>
                  </div>
                  <time
                    className="shrink-0 self-start text-xs text-muted-foreground sm:text-sm"
                    dateTime={record.updatedAt}
                  >
                    {formatProfileDate(record.updatedAt)}
                  </time>
                </OverviewListItem>
              ))}
            </OverviewList>
          ) : (
            <p className="text-sm text-muted-foreground">
              Profiles will appear here as they are updated.
            </p>
          )}
        </OverviewPanel>
      </div>
    </div>
  )
}
