import Link from 'next/link'
import { redirect } from 'next/navigation'

import { SiteHeader } from '@/components/SiteHeader'
import { PageShell } from '@/components/PageShell'
import { getCurrentUser } from '@/lib/auth/getCurrentUser'
import { homeForRole } from '@/lib/auth/homeForRole'
import { site } from '@/lib/site'

export default async function HomePage() {
  const user = await getCurrentUser()
  if (user) redirect(homeForRole(user.role))

  return (
    <>
      <SiteHeader isAdmin={false} isSignedIn={false} title={site.title} />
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
      </PageShell>
    </>
  )
}
