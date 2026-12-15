import Link from 'next/link'

import { PageShell } from '@/components/PageShell'
import { site } from '@/lib/site'

export default function HomePage() {
  return (
    <PageShell>
      <h1 className="text-4xl font-semibold tracking-tight sm:text-5xl">{site.title}</h1>
      <p className="mt-4 max-w-lg text-lg leading-relaxed text-slate-600">{site.description}</p>
      <Link
        className="mt-8 inline-flex rounded-lg bg-teal-800 px-5 py-3 font-medium text-white hover:bg-teal-950 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-teal-800"
        href="/admin"
      >
        Open admin panel
      </Link>
    </PageShell>
  )
}
