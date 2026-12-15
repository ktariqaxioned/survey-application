import Link from 'next/link'
import { BulkSurveyImport } from './BulkSurveyImport'

export const metadata = { title: 'Import surveys' }

export default function BulkSurveyImportPage() {
  return (
    <section>
      <Link className="font-medium text-teal-800 hover:underline" href="/manage/surveys">
        ← Back to survey tools
      </Link>
      <h1 className="mt-5 text-3xl font-semibold">Import multiple surveys</h1>
      <p className="mt-2 text-slate-600">
        Upload one workbook to create many surveys at once. Every worksheet is imported as its own
        survey.
      </p>
      <BulkSurveyImport />
    </section>
  )
}
