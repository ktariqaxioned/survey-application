import Link from 'next/link'

import { PageShell } from '@/components/PageShell'
import { site } from '@/lib/site'

import { currentUser } from '@/lib/currentUser'
import { redirect } from 'next/navigation'

export default async function HomePage() {
  if (await currentUser()) redirect('/dashboard')
  return (
    <PageShell>
      <h1 className="text-4xl font-semibold tracking-tight sm:text-5xl">{site.title}</h1>
      <p className="mt-4 max-w-lg text-lg leading-relaxed text-slate-600">{site.description}</p>
      <Link
        className="mt-8 inline-flex rounded-lg bg-teal-800 px-5 py-3 font-medium text-white hover:bg-teal-950 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-teal-800"
        href="/register"
      >
        Create account
      </Link>
      <Link className="ml-6 font-medium text-teal-800 hover:underline" href="/login">
        Log in
      </Link>
      <a className="mt-8 block w-fit text-sm text-slate-600 underline" href="/admin">
        Open admin panel
      </a>
    </PageShell>
  )
}
