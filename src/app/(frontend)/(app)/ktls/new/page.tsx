import Link from 'next/link'
import config from '@payload-config'
import { getPayload } from 'payload'
import { requireUser } from '@/lib/auth/requireUser'
import { ktlUser, permittedMarketIDs } from '@/access/ktl'
import { KTLDetailsForm } from '../KTLDetailsForm'

export const metadata = { title: 'Add KTL | KTL Excellence Hub' }
export default async function NewKTLPage() {
  const user = await requireUser()
  if (!ktlUser({ user } as never))
    return (
      <section className="hub-panel">
        <h1>Access unavailable</h1>
        <p>Your account cannot add KTL records.</p>
        <Link href="/ktls">Return to the KTL list</Link>
      </section>
    )
  const payload = await getPayload({ config })
  const allowed = await permittedMarketIDs({ user, payload } as never)
  const [markets, specialties, questions] = await Promise.all([
    payload.find({
      collection: 'ktl-markets',
      where: { active: { equals: true } },
      user,
      overrideAccess: false,
      depth: 0,
      limit: 500,
      sort: 'name',
    }),
    payload.find({
      collection: 'ktl-reference-lists',
      where: { and: [{ kind: { equals: 'specialty' } }, { active: { equals: true } }] },
      user,
      overrideAccess: false,
      depth: 0,
      limit: 100,
      sort: 'label',
    }),
    payload.count({
      collection: 'ktl-questions',
      where: { active: { equals: true } },
      user,
      overrideAccess: false,
    }),
  ])
  if (allowed !== true && !allowed.length)
    return (
      <section className="hub-panel">
        <h1>No market assigned</h1>
        <p>Your administrator must assign at least one market before you can add a KTL.</p>
      </section>
    )
  return (
    <div className="hub-add">
      <p className="hub-crumb">
        <Link href="/ktls">KTL profiles</Link> / Add KTL
      </p>
      <header className="hub-heading hub-add-head">
        <div>
          <h1>Add a KTL</h1>
          <p>
            Start with who they are. You'll answer the profile questions next. Nothing is scored
            until you submit.
          </p>
        </div>
      </header>
      <KTLDetailsForm
        markets={markets.docs}
        specialties={specialties.docs}
        allowedMarketIDs={allowed}
        questionCount={questions.totalDocs}
      />
    </div>
  )
}
