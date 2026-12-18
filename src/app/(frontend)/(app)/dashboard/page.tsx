import Link from 'next/link'
import config from '@payload-config'
import { getPayload } from 'payload'

import { requireUser } from '@/lib/auth/requireUser'
import { ktlUser } from '@/access/ktl'

export const metadata = { title: 'Dashboard | KTL Excellence Hub' }

export default async function Dashboard() {
  const user = await requireUser()
  const payload = await getPayload({ config })
  const hasKTLAccess = ktlUser({ user } as never)
  const ktlStatuses = ['not-started', 'draft', 'submitted', 'needs-update'] as const
  const ktlOverview = hasKTLAccess
    ? await Promise.all([
        Promise.all(
          ktlStatuses.map((status) =>
            payload.count({
              collection: 'ktls',
              where: {
                and: [{ archived: { equals: false } }, { profileStatus: { equals: status } }],
              },
              user,
              overrideAccess: false,
            }),
          ),
        ),
        payload.find({
          collection: 'ktls',
          where: { archived: { equals: false } },
          user,
          overrideAccess: false,
          depth: 1,
          limit: 5,
          sort: '-updatedAt',
        }),
      ])
    : undefined
  const ktlCounts = ktlOverview?.[0].map((item) => item.totalDocs) ?? []
  const recentKTLs = ktlOverview?.[1].docs ?? []

  if (!hasKTLAccess) {
    return (
      <section className="ktl-empty">
        <h1>KTL dashboard</h1>
        <p>This account does not have access to KTL profiles.</p>
      </section>
    )
  }

  return (
    <section className="ktl-panel ktl-overview-card" aria-labelledby="ktl-overview-title">
      <header>
        <div>
          <p className="ktl-eyebrow">KTL EXCELLENCE HUB</p>
          <h1 id="ktl-overview-title">Your KTL dashboard</h1>
          <p>Review assigned profiles, continue open assessments, and explore current results.</p>
        </div>
        <div className="ktl-overview-actions">
          <Link className="ktl-button ktl-button-secondary" href="/ktls">
            KTL list
          </Link>
          <Link className="ktl-button ktl-button-primary" href="/map">
            Explore Map
          </Link>
        </div>
      </header>
      <div className="ktl-overview-stats">
        {ktlStatuses.map((status, index) => (
          <article key={status}>
            <span>
              {status.replace('-', ' ').replace(/\b\w/g, (letter) => letter.toUpperCase())}
            </span>
            <strong>{ktlCounts[index] ?? 0}</strong>
          </article>
        ))}
      </div>
      <div className="ktl-overview-recent">
        <h2>Recently updated profiles</h2>
        {recentKTLs.length ? (
          <ul>
            {recentKTLs.map((ktl) => (
              <li key={ktl.id}>
                <Link href={ktl.currentSubmission ? `/ktls/${ktl.id}` : `/ktls/${ktl.id}/profile`}>
                  {ktl.name}
                </Link>
                <span>
                  {typeof ktl.market === 'object' ? ktl.market.name : 'Assigned market'} ·{' '}
                  {ktl.domain.toUpperCase()} · {ktl.tier.toUpperCase()}
                </span>
                <span className={`ktl-status ktl-status-${ktl.profileStatus}`}>
                  {ktl.profileStatus.replace('-', ' ')}
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <p>
            No KTL profiles are assigned yet. Ask your administrator to assign a market or region.
          </p>
        )}
      </div>
    </section>
  )
}
