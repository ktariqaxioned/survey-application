import Link from 'next/link'
import config from '@payload-config'
import { getPayload } from 'payload'

import { requireUser } from '@/lib/auth/requireUser'
import { SurveyFilters } from './SurveyFilters'

export const metadata = { title: 'Dashboard' }

export default async function Dashboard() {
  const user = await requireUser()
  const payload = await getPayload({ config })
  const now = new Date().toISOString()
  const surveys = await payload.find({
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
  })
  const submissions = await payload.find({
    collection: 'submissions',
    user,
    overrideAccess: false,
    pagination: false,
    sort: '-submittedAt',
    depth: 1,
  })

  return (
    <>
      <SurveyFilters
        surveys={surveys.docs}
        completedSurveyIDs={submissions.docs.map((submission) =>
          typeof submission.survey === 'number' ? submission.survey : submission.survey.id,
        )}
      />
      <h2 className="mt-8 border-t border-slate-200 pt-6 text-2xl font-semibold">Your responses</h2>
      {submissions.docs.length === 0 ? (
        <p className="mt-4 text-slate-600">Your submitted surveys will appear here.</p>
      ) : (
        <ul className="mt-4 grid gap-3">
          {submissions.docs.map((submission) => {
            const survey = typeof submission.survey === 'object' ? submission.survey : undefined
            return (
              <li key={submission.id} className="rounded-xl border border-slate-200 bg-white p-4">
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
  )
}
