import Link from 'next/link'
import config from '@payload-config'
import { notFound } from 'next/navigation'
import { getPayload } from 'payload'
import { requireAdmin } from '@/lib/auth/requireAdmin'
import { QuestionImport } from './QuestionImport'

export default async function SurveyToolsDetail({ params }: { params: Promise<{ id: string }> }) {
  const admin = await requireAdmin()
  const id = Number((await params).id)
  if (!Number.isSafeInteger(id) || id < 1) notFound()
  const payload = await getPayload({ config })
  let survey
  try {
    survey = await payload.findByID({
      collection: 'surveys',
      id,
      user: admin,
      overrideAccess: false,
    })
  } catch {
    notFound()
  }
  return (
    <section>
      <Link href="/manage/surveys" className="text-sm font-medium text-teal-800 hover:underline">
        ← Surveys
      </Link>
      <h1 className="mt-5 text-3xl font-semibold">{survey.title} preview</h1>
      {survey.description && <p className="mt-2 text-slate-600">{survey.description}</p>}
      <ol className="mt-6 space-y-4">
        {survey.questions?.map((q, i) => (
          <li key={q.id} className="rounded-xl border border-slate-200 bg-white p-5">
            <p className="font-semibold">
              {i + 1}. {q.prompt}
              {q.required ? ' *' : ''}
            </p>
            <p className="mt-2 text-sm text-slate-500">
              {q.type}
              {q.options?.length ? ': ' + q.options.map((x) => x.label).join(', ') : ''}
            </p>
          </li>
        ))}
      </ol>
      <QuestionImport surveyID={id} />
    </section>
  )
}
