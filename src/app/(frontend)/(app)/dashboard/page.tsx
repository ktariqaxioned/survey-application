import Link from 'next/link'
import config from '@payload-config'
import { getPayload } from 'payload'

import { requireUser } from '@/lib/auth/requireUser'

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
      <h1 className="break-words text-4xl font-semibold tracking-tight">
        Welcome, {user.name || user.email}
      </h1>
      <p className="mt-3 break-words text-slate-600">{user.email}</p>
      <h2 className="mt-12 text-2xl font-semibold">Available surveys</h2>
      {surveys.docs.length === 0 ? (
        <p className="mt-4 text-slate-600">There are no open surveys right now.</p>
      ) : (
        <ul className="mt-5 grid gap-4">
          {surveys.docs.map((survey) => (
            <li key={survey.id} className="rounded-xl border border-slate-200 bg-white p-5">
              <h3 className="text-lg font-semibold">{survey.title}</h3>
              {survey.description && <p className="mt-2 text-slate-600">{survey.description}</p>}
              <p className="mt-3 text-sm text-slate-500">
                {survey.questions?.length ?? 0} questions · closes{' '}
                {new Date(survey.endsAt).toLocaleDateString()}
              </p>
              <Link
                href={`/surveys/${survey.id}`}
                className="mt-4 inline-flex rounded-lg bg-teal-800 px-4 py-2 font-medium text-white hover:bg-teal-950"
              >
                Take survey
              </Link>
            </li>
          ))}
        </ul>
      )}
      <h2 className="mt-12 text-2xl font-semibold">Your responses</h2>
      {submissions.docs.length === 0 ? (
        <p className="mt-4 text-slate-600">Your submitted surveys will appear here.</p>
      ) : (
        <ul className="mt-5 grid gap-3">
          {submissions.docs.map((submission) => {
            const survey = typeof submission.survey === 'object' ? submission.survey : undefined
            return (
              <li key={submission.id} className="rounded-xl border border-slate-200 bg-white p-5">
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
