import Link from 'next/link'
import config from '@payload-config'
import { getPayload } from 'payload'
import { requireAdmin } from '@/lib/auth/requireAdmin'

export const metadata = { title: 'Survey tools' }

export default async function SurveyToolsPage() {
  const admin = await requireAdmin()
  const payload = await getPayload({ config })
  const { docs } = await payload.find({
    collection: 'surveys',
    user: admin,
    overrideAccess: false,
    pagination: false,
    sort: '-updatedAt',
  })
  return (
    <section>
      <h1 className="text-3xl font-semibold">Survey tools</h1>
      <p className="mt-2 text-slate-600">
        Edit questions in Payload. Its question list supports drag-and-drop reordering. Preview and
        import questions here.
      </p>
      <Link
        className="mt-5 inline-flex font-medium text-teal-800 hover:underline"
        href="/admin/collections/surveys/create"
      >
        Create survey
      </Link>
      <span className="mx-3 text-slate-400">·</span>
      <Link
        className="mt-5 inline-flex font-medium text-teal-800 hover:underline"
        href="/manage/surveys/import"
      >
        Import multiple surveys
      </Link>
      <ul className="mt-6 grid gap-3">
        {docs.map((survey) => (
          <li key={survey.id} className="rounded-xl border border-slate-200 bg-white p-5">
            <h2 className="font-semibold">{survey.title}</h2>
            <p className="mt-1 text-sm text-slate-500">
              {survey.status} · {survey.questions?.length ?? 0} questions
            </p>
            <Link
              className="mt-3 inline-flex font-medium text-teal-800 hover:underline"
              href={`/manage/surveys/${survey.id}`}
            >
              Preview and import
            </Link>
            <span className="mx-3 text-slate-400">·</span>
            <Link
              className="font-medium text-teal-800 hover:underline"
              href={`/admin/collections/surveys/${survey.id}`}
            >
              Edit questions
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}
