import Link from 'next/link'
import config from '@payload-config'
import { notFound } from 'next/navigation'
import { getPayload } from 'payload'

import { requireUser } from '@/lib/auth/requireUser'

export const metadata = { title: 'Your response' }

export default async function SubmissionPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser()
  const { id } = await params
  const submissionID = Number(id)
  if (!Number.isSafeInteger(submissionID) || submissionID < 1) notFound()

  const payload = await getPayload({ config })
  let submission
  try {
    submission = await payload.findByID({
      collection: 'submissions',
      id: submissionID,
      user,
      overrideAccess: false,
      depth: 1,
    })
  } catch {
    notFound()
  }

  const survey = typeof submission.survey === 'object' ? submission.survey : undefined

  return (
    <section>
      <Link href="/dashboard" className="text-sm font-medium text-teal-800 hover:underline">
        ← Back to dashboard
      </Link>
      <h1 className="mt-6 text-3xl font-semibold">{survey?.title ?? 'Survey response'}</h1>
      <p className="mt-2 text-sm text-slate-500">
        Submitted {new Date(submission.submittedAt).toLocaleString()}
      </p>
      <dl className="mt-8 space-y-4">
        {submission.answers.map((answer) => (
          <div
            key={answer.id ?? answer.question}
            className="rounded-xl border border-slate-200 bg-white p-5"
          >
            <dt className="font-semibold">{answer.prompt}</dt>
            <dd className="mt-2 whitespace-pre-wrap text-slate-700">
              {answer.type === 'multiselect' && typeof answer.value === 'string'
                ? (() => {
                    try {
                      const values: unknown = JSON.parse(answer.value)
                      return Array.isArray(values)
                        ? values.map(String).join(', ') || 'No answer'
                        : answer.value
                    } catch {
                      return answer.value
                    }
                  })()
                : Array.isArray(answer.value)
                  ? answer.value.map(String).join(', ') || 'No answer'
                  : answer.value == null || answer.value === ''
                    ? 'No answer'
                    : typeof answer.value === 'object'
                      ? JSON.stringify(answer.value)
                      : String(answer.value)}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  )
}
