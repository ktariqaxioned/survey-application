import { getKTLDirectory, type SearchParams } from '@/data/queries/ktls'

import { ktlUser } from '@/access/ktl'
import { requireUser } from '@/lib/auth/requireUser'
import { KTLList } from './KTLList'

export const metadata = { title: 'KTL profiles | KTL Excellence Hub' }

export default async function KTLListPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>
}) {
  const user = await requireUser()
  if (!ktlUser({ user } as never))
    return (
      <section className="grid gap-3 border bg-card p-6 [&>h1]:font-serif [&>h1]:text-2xl [&>p]:text-sm [&>p]:text-muted-foreground">
        <h1>Access unavailable</h1>
        <p>Your account does not have a KTL role. Contact your administrator.</p>
      </section>
    )

  const data = await getKTLDirectory(user, await searchParams)
  if (!data)
    return (
      <section className="grid gap-3 border bg-card p-6 [&>h1]:font-serif [&>h1]:text-2xl [&>p]:text-sm [&>p]:text-muted-foreground">
        <h1>No markets assigned</h1>
        <p>
          Ask your administrator to assign a market or region before you work with KTL profiles.
        </p>
      </section>
    )

  return <KTLList {...data} />
}
