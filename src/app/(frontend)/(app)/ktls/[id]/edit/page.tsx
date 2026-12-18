import Link from 'next/link'
import config from '@payload-config'
import { notFound } from 'next/navigation'
import { getPayload } from 'payload'
import { requireUser } from '@/lib/auth/requireUser'
import { ktlUser, permittedMarketIDs } from '@/access/ktl'
import { KTLDetailsForm } from '../../KTLDetailsForm'

export const metadata = { title: 'Edit KTL details | KTL Excellence Hub' }
export default async function EditKTLPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser()
  if (!ktlUser({ user } as never))
    return (
      <section className="hub-panel">
        <h1>Access unavailable</h1>
        <Link href="/ktls">Return to the KTL list</Link>
      </section>
    )
  const { id: rawID } = await params
  const id = Number(rawID)
  if (!Number.isSafeInteger(id) || id < 1) notFound()
  const payload = await getPayload({ config })
  let ktl
  try {
    ktl = await payload.findByID({ collection: 'ktls', id, user, overrideAccess: false, depth: 1 })
  } catch {
    notFound()
  }
  const allowed = await permittedMarketIDs({ user, payload } as never)
  const [markets, specialties, questions] = await Promise.all([
    payload.find({
      collection: 'ktl-markets',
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
  return (
    <div className="hub-add">
      <p className="hub-crumb">
        <Link href="/ktls">KTL profiles</Link> / <Link href={`/ktls/${id}`}>{ktl.name}</Link> / Edit
        details
      </p>
      <header className="hub-heading hub-add-head">
        <div>
          <h1>Edit KTL details</h1>
          <p>Keep the identity and classification information current.</p>
        </div>
      </header>
      <KTLDetailsForm
        ktl={ktl}
        markets={markets.docs}
        specialties={specialties.docs}
        allowedMarketIDs={allowed}
        questionCount={questions.totalDocs}
      />
    </div>
  )
}
