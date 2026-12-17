import Link from 'next/link'
import config from '@payload-config'
import { getPayload } from 'payload'

import { requireUser } from '@/lib/auth/requireUser'
import { SurveyFilters } from './SurveyFilters'
import { ktlUser } from '@/access/ktl'

export const metadata = { title: 'Dashboard' }

export default async function Dashboard() {
  const user = await requireUser()
  const payload = await getPayload({ config })
  const now = new Date().toISOString()
  const canReadSurveys = user.role === 'admin' || user.role === 'user'
  const [surveys, submissions] = canReadSurveys
    ? await Promise.all([
        payload.find({
          collection: 'surveys',
          user,
          overrideAccess: false,
          pagination: false,
          where: {
            and: [
              { status: { equals: 'published' } },
              { startsAt: { less_than_equal: now } },
              { endsAt: { greater_than_equal: now } },
            ],
          },
        }),
        payload.find({
          collection: 'submissions',
          user,
          overrideAccess: false,
          pagination: false,
          sort: '-submittedAt',
          depth: 1,
        }),
      ])
    : [undefined, undefined]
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

  return (
    <>
      {hasKTLAccess && (
        <section className="ktl-panel ktl-overview-card" aria-labelledby="ktl-overview-title">
          <header>
            <div>
              <p className="ktl-eyebrow">KTL EXCELLENCE HUB</p>
              <h1 id="ktl-overview-title">Your KTL dashboard</h1>
              <p>
                Review assigned profiles, continue open assessments, and explore current results.
              </p>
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
                    <Link
                      href={ktl.currentSubmission ? `/ktls/${ktl.id}` : `/ktls/${ktl.id}/profile`}
                    >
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
                No KTL profiles are assigned yet. Ask your administrator to assign a market or
                region.
              </p>
            )}
          </div>
        </section>
      )}
      {surveys && submissions && (
        <>
          <SurveyFilters
            surveys={surveys.docs}
            completedSurveyIDs={submissions.docs.map((submission) =>
              typeof submission.survey === 'number' ? submission.survey : submission.survey.id,
            )}
          />
          <h2 className="mt-8 border-t border-slate-200 pt-6 text-2xl font-semibold">
            Your responses
          </h2>
          {submissions.docs.length === 0 ? (
            <p className="mt-4 text-slate-600">Your submitted surveys will appear here.</p>
          ) : (
            <ul className="mt-4 grid gap-3">
              {submissions.docs.map((submission) => {
                const survey = typeof submission.survey === 'object' ? submission.survey : undefined
                return (
                  <li
                    key={submission.id}
                    className="rounded-xl border border-slate-200 bg-white p-4"
                  >
                    <h3 className="font-semibold">{survey?.title ?? 'Survey response'}</h3>
                    <p className="mt-2 text-sm text-slate-500">
                      Submitted {new Date(submission.submittedAt).toLocaleString()}
                    </p>
                    <Link
                      href={`/submissions/${submission.id}`}
                      className="mt-3 inline-flex font-medium text-teal-800 hover:underline"
                    >
                      View response
                    </Link>
                  </li>
                )
              })}
            </ul>
          )}
        </>
      )}
    </>
  )
}
