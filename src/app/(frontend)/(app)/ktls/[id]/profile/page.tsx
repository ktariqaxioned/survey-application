import Link from 'next/link'
import config from '@payload-config'
import { notFound } from 'next/navigation'
import { getPayload } from 'payload'
import { requireUser } from '@/lib/auth/requireUser'
import { ktlUser, relationID } from '@/access/ktl'
import { roleKeys, suggestedRoles } from '@/lib/ktl/display'
import { ProfileQuestionnaire } from './ProfileQuestionnaire'
import { cn } from '@/lib/utils'
import { hubButton, hubCrumb } from '@/components/ktl/variants'

export const metadata = { title: 'Profile questionnaire | KTL Excellence Hub' }
export default async function KTLProfilePage({ params }: { params: Promise<{ id: string }> }) {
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
  const payload = await getPayload({ config })
  let ktl
  try {
    ktl = await payload.findByID({ collection: 'ktls', id, user, overrideAccess: false, depth: 1 })
  } catch {
    notFound()
  }
  const [
    questionResults,
    scoringQuestions,
    draftResults,
    latestSubmissionResults,
    products,
    rules,
    archetypes,
    actions,
  ] = await Promise.all([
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
        collection: 'ktl-questions',
        where: { active: { equals: true } },
        overrideAccess: true,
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
      payload.find({
        collection: 'ktl-scoring-rules',
        sort: '-version',
        limit: 1,
        depth: 0,
        overrideAccess: true,
      }),
      payload.find({
        collection: 'ktl-archetypes',
        where: { active: { equals: true } },
        user,
        overrideAccess: false,
        depth: 0,
        pagination: false,
      }),
      payload.find({
        collection: 'ktl-actions',
        where: { active: { equals: true } },
        user,
        overrideAccess: false,
        depth: 0,
        pagination: false,
      }),
    ])
  const roles = Object.fromEntries(
    roleKeys.map((key) => {
      const item = archetypes.docs.find((archetype) => archetype.key === key)
      return [
        key,
        {
          label: item?.label ?? suggestedRoles[key].label,
          description: item?.description ?? suggestedRoles[key].description,
        },
      ]
    }),
  ) as typeof suggestedRoles
  const actionLabels = Object.fromEntries(
    (['activate', 'engage', 'develop', 'monitor'] as const).map((key) => {
      const item = actions.docs.find((action) => action.key === key)
      return [key, item?.label ?? key.charAt(0).toUpperCase() + key.slice(1)]
    }),
  ) as Record<'activate' | 'engage' | 'develop' | 'monitor', string>
  const scoringByID = new Map(scoringQuestions.docs.map((question) => [question.id, question]))
  const questions = questionResults.docs
    .filter(
      (question) =>
        question.domain === 'both' || question.domain === ktl.domain || ktl.domain === 'both',
    )
    .map((question) => {
      const scoring = scoringByID.get(question.id)
      return {
        ...question,
        scoreGroup: scoring?.scoreGroup ?? 'readiness',
        archetype: scoring?.archetype ?? 'trainer',
      }
    })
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
  const specialty = typeof ktl.specialty === 'object' ? ktl.specialty.label : 'Specialty'
  const marketName = typeof ktl.market === 'object' ? ktl.market.name : 'Assigned market'
  if (questions.length === 0)
    return (
      <section className="border border-[#d6d6d6] bg-white p-6">
        <h1 className="font-serif text-3xl text-[#101114]">Questionnaire unavailable</h1>
        <p className="my-3 text-[#646464]">
          There are no active questions configured. Contact your administrator.
        </p>
        <Link
          className={cn(
            'inline-flex items-center justify-center no-underline',
            hubButton({ tone: 'outline' }),
          )}
          href={`/ktls/${id}`}
        >
          Return to profile
        </Link>
      </section>
    )
  return (
    <div>
      <p className={hubCrumb}>
        <Link href="/ktls">KTL profiles</Link> / <Link href={`/ktls/${id}`}>{ktl.name}</Link> / Profile
      </p>
      <ProfileQuestionnaire
        ktl={{
          id,
          name: ktl.name,
          specialty,
          institution: ktl.institution,
          market: marketName,
          domain: ktl.domain,
          tier: ktl.tier,
          dateOfProfiling: ktl.dateOfProfiling,
        }}
        questions={questions}
        draft={draft}
        priorAnswers={submission?.answers ?? []}
        products={products.docs}
        previousProducts={previousProducts}
        draftOwner={readOnly ? owner : undefined}
        readOnly={readOnly}
        hasHistory={Boolean(submission)}
        roles={roles}
        actionLabels={actionLabels}
        thresholds={{
          influence: rules.docs[0]?.influenceThreshold ?? 7,
          advocacy: rules.docs[0]?.advocacyThreshold ?? 8,
        }}
      />
    </div>
  )
}
