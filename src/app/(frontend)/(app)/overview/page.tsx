import Link from 'next/link'
import { redirect } from 'next/navigation'
import { getPayload } from 'payload'
import config from '@payload-config'

import { KTLProfileStatus } from '@/components/KTLProfileStatus'
import { requireUser } from '@/lib/auth/requireUser'
import {
  actionKeys,
  annualReviewCutoff,
  formatProfileDate,
  labelForKey,
  marketScope,
  profileHref,
  profileResults,
  reviewDueWhere,
  roleKeys,
  strategicActions,
  suggestedRoles,
} from '@/lib/ktl/display'

export const metadata = { title: 'Overview | KTL Excellence Hub' }

export default async function OverviewPage() {
  const user = await requireUser()
  if (user.role === 'user') redirect('/dashboard')

  const payload = await getPayload({ config })
  const cutoff = annualReviewCutoff()
  const access = { user, overrideAccess: false }
  const activeRecords = { archived: { equals: false } }
  const [scored, reviews, drafts, openUpdates, recent, actions, archetypes] = await Promise.all([
    payload.find({
      collection: 'ktls',
      ...access,
      where: { ...activeRecords, currentSubmission: { exists: true } },
      depth: 0,
      pagination: false,
      select: { currentResult: true },
    }),
    payload.find({
      collection: 'ktls',
      ...access,
      where: { and: [activeRecords, reviewDueWhere(cutoff)] },
      depth: 0,
      limit: 4,
      sort: 'dateOfProfiling',
    }),
    payload.find({
      collection: 'ktls',
      ...access,
      where: { ...activeRecords, profileStatus: { equals: 'draft' } },
      depth: 0,
      limit: 2,
      sort: '-updatedAt',
    }),
    payload.find({
      collection: 'ktl-profile-drafts',
      ...access,
      where: {
        'ktl.archived': { equals: false },
        'ktl.profileStatus': { in: ['submitted', 'needs-update'] },
        'ktl.dateOfProfiling': { greater_than: cutoff },
      },
      depth: 1,
      limit: 2,
      sort: '-updatedAt',
    }),
    payload.find({
      collection: 'ktls',
      ...access,
      where: activeRecords,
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
  const attention = [
    ...reviews.docs.map((record) => ({
      record,
      detail: `Last profiled ${formatProfileDate(record.dateOfProfiling)}`,
      label: 'Yearly review due',
      reviewDue: true,
      status: record.profileStatus,
    })),
    ...drafts.docs.map((record) => ({
      record,
      detail: 'Results appear after submission',
      label: 'Draft awaiting submission',
      reviewDue: false,
      status: record.profileStatus,
    })),
    ...openUpdates.docs.flatMap(({ ktl, editor, updatedAt }) =>
      typeof ktl === 'object'
        ? [
            {
              record: ktl,
              detail: `${typeof editor === 'object' ? editor.name || 'Team member' : 'Team member'} · ${formatProfileDate(updatedAt)}`,
              label: 'Update in progress',
              reviewDue: false,
              status: 'needs-update' as const,
            },
          ]
        : [],
    ),
  ]

  return (
    <div className="hub-overview">
      <header className="hub-heading">
        <div>
          <p className="hub-kicker">{marketScope(user.role)}</p>
          <h1>Overview</h1>
        </div>
        <Link href="/ktls" className="hub-button">
          View KTL profiles <span aria-hidden="true">→</span>
        </Link>
      </header>

      <div className="hub-overview-grid">
        <section className="hub-panel" aria-labelledby="strategy-heading">
          <header className="hub-panel-header">
            <h2 id="strategy-heading">Strategic importance</h2>
            <Link className="hub-text-link" href="/map">
              Open the map
            </Link>
          </header>
          <div className="hub-strategy-grid">
            {actionKeys.map((key) => (
              <Link
                key={key}
                href={`/map?action=${key}`}
                className={`hub-strategy hub-action-${key}`}
              >
                <h3>{actionConfig.get(key)?.label ?? labelForKey(key)}</h3>
                <strong>{results.filter((result) => result.action === key).length}</strong>
                <p>{actionConfig.get(key)?.description ?? strategicActions[key]}</p>
              </Link>
            ))}
          </div>
          <p className="hub-muted hub-strategy-note">
            The map groups submitted profiles by influence and advocacy.
          </p>
        </section>

        <section className="hub-panel" aria-labelledby="attention-heading">
          <header className="hub-panel-header">
            <h2 id="attention-heading">Needs your attention</h2>
          </header>
          {attention.length ? (
            <ul className="hub-panel-list">
              {attention.map(({ record, detail, label, reviewDue, status }) => (
                <li key={record.id}>
                  <div>
                    <Link className="hub-record-link" href={profileHref(record)}>
                      {record.name}
                    </Link>
                    <p className="hub-muted">{detail}</p>
                  </div>
                  <KTLProfileStatus status={status} reviewDue={reviewDue} label={label} />
                </li>
              ))}
            </ul>
          ) : (
            <p className="hub-muted">No reviews, drafts or open updates in your markets.</p>
          )}
          {reviews.totalDocs > reviews.docs.length && (
            <Link className="hub-text-link hub-panel-more" href="/ktls?status=review-due">
              View all reviews due
            </Link>
          )}
          {drafts.totalDocs > drafts.docs.length && (
            <Link className="hub-text-link hub-panel-more" href="/ktls?status=draft">
              View all drafts
            </Link>
          )}
        </section>

        <section className="hub-panel" aria-labelledby="roles-heading">
          <header className="hub-panel-header">
            <h2 id="roles-heading">Roles KTLs may suit</h2>
          </header>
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
                    className="hub-text-link"
                    href={`/map?archetype=${key}`}
                    aria-label={`${count} KTLs for ${role.label}`}
                  >
                    {count} {count === 1 ? 'KTL' : 'KTLs'}
                  </Link>
                </li>
              )
            })}
          </ul>
        </section>

        <section className="hub-panel" aria-labelledby="recent-heading">
          <header className="hub-panel-header">
            <h2 id="recent-heading">Recently updated</h2>
          </header>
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
