import Link from 'next/link'
import { Card } from '@/components/ui/card'
import { Button, buttonVariants } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { NativeSelect } from '@/components/ui/native-select'
import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from '@/components/ui/table'
import { DomainBadge, TierBadge, ActionBadge } from '@/components/ktl/StatusBadges'
import { cn } from '@/lib/utils'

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
    <div className="grid gap-4">
      <header className="flex flex-wrap items-end justify-between gap-4 [&_h1]:my-1 [&_h1]:font-serif [&_h1]:text-4xl [&_p:last-child]:text-sm [&_p:last-child]:text-muted-foreground [&_strong_a]:hover:underline">
        <div>
          <p className="text-xs font-bold tracking-widest text-muted-foreground uppercase">
            {scope}
          </p>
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
        <Link className={cn(buttonVariants({ size: 'lg' }), 'h-10 rounded-none')} href="/ktls/new">
          <span aria-hidden="true">＋</span> Add KTL
        </Link>
      </header>

      <form
        action="/ktls"
        className="grid grid-cols-[minmax(0,360px)_auto] items-start gap-2 [&>label]:col-span-full [&>label]:text-sm [&>label]:font-medium"
        key={listHref({})}
        role="search"
      >
        <label htmlFor="profile-search">Search</label>
        <div className="relative [&>button]:absolute [&>button]:inset-y-0 [&>button]:right-0 [&>button]:grid [&>button]:w-10 [&>button]:place-items-center [&>button]:hover:bg-accent [&_svg]:size-4">
          <Input
            className="h-10 rounded-none pr-10"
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
          className="contents open:[&::details-content]:contents [&>summary]:list-none [&>summary]:cursor-pointer [&>summary::-webkit-details-marker]:hidden"
          open={Boolean(query.market || query.domain || query.tier || query.status)}
        >
          <summary
            className={cn(
              buttonVariants({ variant: 'outline', size: 'lg' }),
              'h-10 rounded-none [&>svg]:size-4',
            )}
          >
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
          <div className="col-span-full flex flex-wrap items-end gap-3 border bg-card p-4">
            <div className="grid min-w-0 flex-[1_1_120px] gap-1.5 text-sm font-medium">
              <label htmlFor="profile-filter-market">Market</label>
              <NativeSelect
                className="rounded-none"
                id="profile-filter-market"
                name="market"
                defaultValue={query.market}
              >
                <option value="">All markets</option>
                {markets.map(({ id, name }) => (
                  <option key={id} value={id}>
                    {name}
                  </option>
                ))}
              </NativeSelect>
            </div>
            <div className="grid min-w-0 flex-[1_1_120px] gap-1.5 text-sm font-medium">
              <label htmlFor="profile-filter-domain">Domain</label>
              <NativeSelect
                className="rounded-none"
                id="profile-filter-domain"
                name="domain"
                defaultValue={query.domain}
              >
                <option value="">All domains</option>
                <option value="gain">GAIN</option>
                <option value="skin">SKIN</option>
                <option value="both">Both</option>
              </NativeSelect>
            </div>
            <div className="grid min-w-0 flex-[1_1_120px] gap-1.5 text-sm font-medium">
              <label htmlFor="profile-filter-tier">Tier</label>
              <NativeSelect
                className="rounded-none"
                id="profile-filter-tier"
                name="tier"
                defaultValue={query.tier}
              >
                <option value="">All tiers</option>
                {['lt', 'lmt', 'ascent', 'apex', 'edge'].map((tier) => (
                  <option key={tier} value={tier}>
                    {tier.toUpperCase()}
                  </option>
                ))}
              </NativeSelect>
            </div>
            <div className="grid min-w-0 flex-[1_1_120px] gap-1.5 text-sm font-medium">
              <label htmlFor="profile-filter-status">Status</label>
              <NativeSelect
                className="rounded-none"
                id="profile-filter-status"
                name="status"
                defaultValue={query.status}
              >
                <option value="">All statuses</option>
                <option value="not-started">Not started</option>
                <option value="draft">Draft</option>
                <option value="scored">Submitted and scored</option>
                <option value="submitted">Submitted</option>
                <option value="needs-update">Needs update</option>
                <option value="review-due">Review due</option>
              </NativeSelect>
            </div>
            <div className="grid min-w-0 flex-[1_1_120px] gap-1.5 text-sm font-medium">
              <label htmlFor="profile-filter-sort">Sort by</label>
              <NativeSelect
                className="rounded-none"
                id="profile-filter-sort"
                name="sort"
                defaultValue={query.sort}
              >
                <option value="name">Name A–Z</option>
                <option value="-name">Name Z–A</option>
                <option value="market">Market</option>
                <option value="domain">Domain</option>
                <option value="tier">Tier</option>
                <option value="profileStatus">Status</option>
                <option value="-dateOfProfiling">Recently profiled</option>
                <option value="dateOfProfiling">Oldest profiling date</option>
              </NativeSelect>
            </div>
            <Button size="lg" className="h-10 rounded-none" type="submit">
              Apply
            </Button>
            <Link className="text-sm underline underline-offset-4 hover:text-primary" href="/ktls">
              Clear filters
            </Link>
          </div>
        </details>
      </form>
      <details className="text-sm [&>summary]:w-fit [&>summary]:cursor-pointer [&>summary]:underline [&>p]:mt-2 [&>p]:max-w-[70ch] [&>p]:text-muted-foreground">
        <summary>
          <span>How “May suit” and strategic importance are worked out</span>
        </summary>
        <p>
          Strategic importance comes from the profile’s influence and advocacy scores. “May suit”
          lists roles where the profile meets the readiness criteria for its current tier.
        </p>
      </details>

      {filtered && (
        <p className="text-sm text-muted-foreground">
          {total} matching {total === 1 ? 'profile' : 'profiles'}
        </p>
      )}
      {records.length ? (
        <div
          className="overflow-x-auto border bg-card"
          role="region"
          aria-label="KTL profiles table"
          tabIndex={0}
        >
          <Table className="min-w-[850px] [&_thead_a]:inline-flex [&_thead_a]:items-center [&_thead_a]:gap-1 [&_thead_a]:whitespace-nowrap [&_tbody_th]:w-[22%] [&_tbody_th]:font-normal [&_tbody_td:nth-child(6)]:w-[15%]">
            <TableHeader>
              <TableRow>
                <TableHead scope="col" aria-sort={sortDirection('name')}>
                  <Link href={sortHref('name')}>
                    Name <span aria-hidden="true">{sortIcon('name')}</span>
                  </Link>
                </TableHead>
                <TableHead scope="col">Market</TableHead>
                <TableHead scope="col">Domain</TableHead>
                <TableHead scope="col">Tier</TableHead>
                <TableHead scope="col">Strategic importance</TableHead>
                <TableHead scope="col">May suit</TableHead>
                <TableHead scope="col" aria-sort={sortDirection('dateOfProfiling')}>
                  <Link href={sortHref('dateOfProfiling')}>
                    Last profiled <span aria-hidden="true">{sortIcon('dateOfProfiling')}</span>
                  </Link>
                </TableHead>
                <TableHead scope="col">Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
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
                  <TableRow key={record.id}>
                    <TableHead scope="row">
                      <Link
                        className="font-semibold text-foreground hover:underline"
                        href={profileHref(record)}
                      >
                        {record.name}
                      </Link>
                      <span className="mt-1 block text-xs text-muted-foreground">
                        {[specialty, record.institution].filter(Boolean).join(' · ')}
                      </span>
                      {duplicateNames.includes(record.name) && (
                        <span className="mt-1 block text-xs text-muted-foreground">
                          <span aria-hidden="true">ⓘ</span> Same name as another KTL.
                        </span>
                      )}
                    </TableHead>
                    <TableCell>{market}</TableCell>
                    <TableCell>
                      <DomainBadge domain={record.domain} />
                    </TableCell>
                    <TableCell>
                      <TierBadge tier={record.tier} />
                    </TableCell>
                    <TableCell>
                      {action ? (
                        <ActionBadge
                          action={action}
                          label={actions[action] ?? labelForKey(action)}
                        />
                      ) : (
                        <span className="text-sm text-muted-foreground">
                          {hasSubmission ? 'Unavailable' : 'Profile not submitted'}
                        </span>
                      )}
                    </TableCell>
                    <TableCell>
                      {roleLabels.slice(0, 2).join(', ') || '—'}
                      {roleLabels.length > 2 && (
                        <span
                          className="text-sm text-muted-foreground"
                          title={roleLabels.slice(2).join(', ')}
                        >
                          {' '}
                          +{roleLabels.length - 2}
                        </span>
                      )}
                    </TableCell>
                    <TableCell className="whitespace-nowrap">
                      {hasSubmission ? (
                        formatProfileDate(record.dateOfProfiling)
                      ) : (
                        <span className="text-sm text-muted-foreground">Never</span>
                      )}
                    </TableCell>
                    <TableCell>
                      <KTLProfileStatus
                        status={record.profileStatus}
                        reviewDue={isReviewDue(record, cutoff)}
                      />
                    </TableCell>
                  </TableRow>
                )
              })}
            </TableBody>
          </Table>
        </div>
      ) : (
        <Card className="items-start gap-2 rounded-none border p-6 ring-0 [&>h2]:font-serif [&>h2]:text-xl">
          <h2>
            {page > 1
              ? 'No profiles on this page'
              : filtered
                ? 'No matching KTLs'
                : 'No KTL profiles yet'}
          </h2>
          <p className="text-sm text-muted-foreground">
            {page > 1
              ? 'Return to the first page to see available profiles.'
              : filtered
                ? 'Adjust your search or filters to see more profiles.'
                : 'Add a KTL to start building your profile directory.'}
          </p>
          {page > 1 ? (
            <Link
              className={cn(
                buttonVariants({ variant: 'outline', size: 'lg' }),
                'h-10 rounded-none [&>svg]:size-4',
              )}
              href={listHref({})}
            >
              First page
            </Link>
          ) : filtered ? (
            <Link
              className={cn(
                buttonVariants({ variant: 'outline', size: 'lg' }),
                'h-10 rounded-none [&>svg]:size-4',
              )}
              href="/ktls"
            >
              Clear filters
            </Link>
          ) : (
            <Link
              className={cn(buttonVariants({ size: 'lg' }), 'h-10 rounded-none')}
              href="/ktls/new"
            >
              Add KTL
            </Link>
          )}
        </Card>
      )}

      {pages > 1 && page <= pages && (
        <nav
          className="flex flex-wrap items-center justify-between gap-3 text-sm text-muted-foreground [&>div]:flex [&>div]:gap-2"
          aria-label="KTL profile pages"
        >
          <span>
            Showing {(page - 1) * pageSize + 1}–{Math.min(page * pageSize, total)} of {total}
          </span>
          <div>
            {page > 1 && (
              <Link
                className={cn(
                  buttonVariants({ variant: 'outline', size: 'lg' }),
                  'h-10 rounded-none [&>svg]:size-4',
                )}
                href={listHref({ page: String(page - 1) })}
              >
                Previous
              </Link>
            )}
            {page < pages && (
              <Link
                className={cn(
                  buttonVariants({ variant: 'outline', size: 'lg' }),
                  'h-10 rounded-none [&>svg]:size-4',
                )}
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
