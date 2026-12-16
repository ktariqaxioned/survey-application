import Link from 'next/link'
import config from '@payload-config'
import { notFound } from 'next/navigation'
import { getPayload } from 'payload'
import { requireUser } from '@/lib/auth/requireUser'
import { ktlUser, relationID } from '@/access/ktl'
import { ProfileQuestionnaire } from './ProfileQuestionnaire'

export const metadata = { title: 'Profile questionnaire | KTL Excellence Hub' }
export default async function KTLProfilePage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser()
  if (!ktlUser({ user } as never))
    return (
      <section className="ktl-panel">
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
  const [questionResults, draftResults, latestSubmissionResults, products] = await Promise.all([
    payload.find({
      collection: 'ktl-questions',
      where: { active: { equals: true } },
      user,
      overrideAccess: false,
      depth: 0,
      pagination: false,
      sort: 'order',
    }),
    payload.find({
      collection: 'ktl-profile-drafts',
      where: { ktl: { equals: id } },
      user,
      overrideAccess: false,
      depth: 1,
      limit: 1,
    }),
    payload.find({
      collection: 'ktl-submissions',
      where: { ktl: { equals: id } },
      user,
      overrideAccess: false,
      depth: 0,
      limit: 1,
      sort: '-submittedAt',
    }),
    payload.find({
      collection: 'ktl-reference-lists',
      where: { active: { equals: true } },
      user,
      overrideAccess: false,
      depth: 0,
      limit: 500,
    }),
  ])
  const questions = questionResults.docs.filter(
    (question) =>
      question.domain === 'both' || question.domain === ktl.domain || ktl.domain === 'both',
  )
  const draft = draftResults.docs[0]
  const submission = latestSubmissionResults.docs[0]
  const previousProducts = submission
    ? {
        competitorProducts: submission.competitorProducts,
        axProducts: submission.axProducts,
        cxProducts: submission.cxProducts,
        rxProducts: submission.rxProducts,
      }
    : undefined
  const owner =
    draft?.editor && typeof draft.editor === 'object'
      ? draft.editor.name || draft.editor.email
      : 'Another user'
  const readOnly = Boolean(draft && relationID(draft.editor) !== user.id && user.role !== 'admin')
  if (questions.length === 0)
    return (
      <section className="ktl-stack">
        <div className="ktl-breadcrumb">
          <Link href="/ktls">KTL list</Link>
          <span>/</span>
          <span>{ktl.name}</span>
        </div>
        <section className="ktl-empty">
          <h1>Questionnaire unavailable</h1>
          <p>There are no active questions configured. Contact your administrator.</p>
          <Link className="ktl-button ktl-button-secondary" href={`/ktls/${id}`}>
            Return to profile
          </Link>
        </section>
      </section>
    )
  return (
    <div className="ktl-stack ktl-questionnaire-page">
      <div className="ktl-breadcrumb">
        <Link href="/ktls">KTL list</Link>
        <span>/</span>
        <Link href={`/ktls/${id}`}>{ktl.name}</Link>
        <span>/</span>
        <span>Profile</span>
      </div>
      <header className="ktl-page-heading">
        <div>
          <p className="ktl-eyebrow">KTL PROFILE</p>
          <h1>Assess {ktl.name}</h1>
          <p>
            Choose one answer level for each question. Use current evidence and complete all
            required questions.
          </p>
        </div>
        <span className="ktl-domain-chip">{ktl.domain.toUpperCase()}</span>
      </header>
      <div className="ktl-guidance">
        <strong>Record only relevant information.</strong>
        <span>Follow applicable privacy, governance and compliance requirements.</span>
      </div>
      <ProfileQuestionnaire
        ktlID={id}
        name={ktl.name}
        domain={ktl.domain}
        market={
          typeof ktl.market === 'object'
            ? ktl.market
            : ({ id: ktl.market, name: 'Assigned market' } as never)
        }
        questions={questions}
        draft={draft}
        priorAnswers={submission?.answers ?? []}
        products={products.docs}
        previousProducts={previousProducts}
        draftOwner={readOnly ? owner : undefined}
        readOnly={readOnly}
      />
    </div>
  )
}
