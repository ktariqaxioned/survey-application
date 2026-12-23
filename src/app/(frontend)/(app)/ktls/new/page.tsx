import Link from 'next/link'
import config from '@payload-config'
import { getPayload } from 'payload'
import { requireUser } from '@/lib/auth/requireUser'
import { ktlUser, permittedMarketIDs } from '@/access/ktl'
import { KTLDetailsForm } from '../KTLDetailsForm'
import { hubCrumb } from '@/components/ktl/variants'

export const metadata = { title: 'Add KTL | KTL Excellence Hub' }
export default async function NewKTLPage() {
  const user = await requireUser()
  if (!ktlUser({ user } as never))
    return (
      <section className="border border-[#d6d6d6] bg-white p-6">
        <h1 className="font-serif text-3xl text-[#101114]">Access unavailable</h1>
        <p className="my-3 text-[#646464]">Your account cannot add KTL records.</p>
        <Link className="text-[#181b21] underline" href="/ktls">
          Return to the KTL list
        </Link>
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
      <section className="border border-[#d6d6d6] bg-white p-6">
        <h1 className="font-serif text-3xl text-[#101114]">No market assigned</h1>
        <p className="mt-3 text-[#646464]">
          Your administrator must assign at least one market before you can add a KTL.
        </p>
      </section>
    )
  return (
    <div className="max-w-[1040px]">
      <p className={hubCrumb}>
        <Link href="/ktls">KTL profiles</Link> / Add KTL
      </p>
      <header className="mb-5">
        <div>
          <h1 className="mb-1.5 font-serif text-[clamp(34px,3.1vw,51px)] leading-[1.08] font-normal tracking-[-0.025em] text-[#101114]">
            Add a KTL
          </h1>
          <p className="max-w-[80ch] text-[#646464]">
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
