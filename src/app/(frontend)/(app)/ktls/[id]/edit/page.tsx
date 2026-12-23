import { getKTLByID, getKTLFormOptions } from '@/data/queries/ktl-details'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { requireUser } from '@/lib/auth/requireUser'
import { ktlUser } from '@/access/ktl'
import { KTLDetailsForm } from '../../KTLDetailsForm'
import { hubCrumb } from '@/components/ktl/variants'

export const metadata = { title: 'Edit KTL details | KTL Excellence Hub' }
export default async function EditKTLPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser()
  if (!ktlUser({ user } as never))
    return (
      <section className="border border-[#d6d6d6] bg-white p-6">
        <h1 className="font-serif text-3xl text-[#101114]">Access unavailable</h1>
        <Link className="text-[#181b21] underline" href="/ktls">
          Return to the KTL list
        </Link>
      </section>
    )
  const { id: rawID } = await params
  const id = Number(rawID)
  if (!Number.isSafeInteger(id) || id < 1) notFound()
  let ktl
  try {
    ktl = await getKTLByID(user, id, 1)
  } catch {
    notFound()
  }
  const { allowed, markets, specialties, questions } = await getKTLFormOptions(user, false)
  return (
    <div className="max-w-[1040px]">
      <p className={hubCrumb}>
        <Link href="/ktls">KTL profiles</Link> / <Link href={`/ktls/${id}`}>{ktl.name}</Link> / Edit
        details
      </p>
      <header className="mb-5">
        <div>
          <h1 className="mb-1.5 font-serif text-[clamp(34px,3.1vw,51px)] leading-[1.08] font-normal tracking-[-0.025em] text-[#101114]">
            Edit KTL details
          </h1>
          <p className="text-[#646464]">Keep the identity and classification information current.</p>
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
