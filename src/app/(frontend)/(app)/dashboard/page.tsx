import { getLatestSubmittedKTL } from '@/data/queries/dashboard'
import { redirect } from 'next/navigation'

import { requireUser } from '@/lib/auth/requireUser'
import { ktlUser } from '@/access/ktl'
import { Card, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'

export const metadata = { title: 'Dashboard | KTL Excellence Hub' }

export default async function Dashboard() {
  const user = await requireUser()
  const hasKTLAccess = ktlUser({ user } as never)
  if (!hasKTLAccess) {
    return (
      <section className="mx-auto max-w-2xl">
        <Card>
          <CardHeader>
            <CardTitle>KTL dashboard</CardTitle>
            <CardDescription>This account does not have access to KTL profiles.</CardDescription>
          </CardHeader>
        </Card>
      </section>
    )
  }

  const latestSubmitted = await getLatestSubmittedKTL(user)

  if (latestSubmitted) {
    redirect(`/ktls/${latestSubmitted.id}`)
  }

  return (
    <section className="mx-auto max-w-2xl">
      <Card>
        <CardHeader>
          <CardTitle>No submitted KTL profiles</CardTitle>
          <CardDescription>Open a profile from the KTL profiles list after submitting it to view its dashboard results.</CardDescription>
        </CardHeader>
      </Card>
    </section>
  )
}
