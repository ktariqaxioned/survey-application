import Link from 'next/link'
import config from '@payload-config'
import { notFound, redirect } from 'next/navigation'
import { getPayload } from 'payload'

import { requireUser } from '@/lib/auth/requireUser'
import { SurveyForm } from './SurveyForm'

export default async function SurveyPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser()
  const { id } = await params
  const surveyID = Number(id)
  if (!Number.isSafeInteger(surveyID) || surveyID < 1) notFound()

  const payload = await getPayload({ config })
  let survey
  try {
    survey = await payload.findByID({
      collection: 'surveys',
      id: surveyID,
      user,
      overrideAccess: false,
    })
  } catch {
    notFound()
  }

  const now = Date.now()
  if (
    survey.status !== 'published' ||
    Date.parse(survey.startsAt) > now ||
    Date.parse(survey.endsAt) < now
  ) {
    redirect('/dashboard')
  }

  const prior = await payload.find({
    collection: 'submissions',
    user,
    overrideAccess: false,
    where: { survey: { equals: survey.id } },
    limit: 1,
  })
  if (!survey.allowDuplicateSubmissions && prior.totalDocs > 0) {
    return (
      <section>
        <Link href="/dashboard" className="text-sm font-medium text-teal-800 hover:underline">
          ← Back to dashboard
        </Link>
        <h1 className="mt-6 text-3xl font-semibold">{survey.title}</h1>
        <p className="mt-4 rounded-lg bg-amber-50 p-4 text-amber-900">
          You have already submitted this survey.
        </p>
      </section>
    )
  }

  return (
    <section>
      <Link href="/dashboard" className="text-sm font-medium text-teal-800 hover:underline">
        ← Back to dashboard
      </Link>
      <h1 className="mt-6 text-3xl font-semibold">{survey.title}</h1>
      {survey.description && <p className="mt-3 text-slate-600">{survey.description}</p>}
      <SurveyForm survey={survey} />
    </section>
  )
}
