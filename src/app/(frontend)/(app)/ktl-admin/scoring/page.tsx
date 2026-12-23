import config from '@payload-config'
import { getPayload } from 'payload'
import { requireUser } from '@/lib/auth/requireUser'
import { ScoringEditor } from './ScoringEditor'

export const metadata = { title: 'KTL scoring setup | KTL Excellence Hub' }

export default async function KTLScoringAdminPage() {
  const user = await requireUser()
  if (user.role !== 'admin')
    return <section className="grid gap-3 border bg-card p-6 [&>h1]:font-serif [&>h1]:text-2xl [&>p]:text-sm [&>p]:text-muted-foreground"><h1>Admin access required</h1><p>This scoring workspace is available to Admins only.</p></section>
  const payload = await getPayload({ config })
  const liveUser = await payload.findByID({ collection: 'users', id: user.id, depth: 0, overrideAccess: true })
  if (liveUser.role !== 'admin' || liveUser.active === false) return <section className="grid gap-3 border bg-card p-6 [&>h1]:font-serif [&>h1]:text-2xl [&>p]:text-sm [&>p]:text-muted-foreground"><h1>Admin access required</h1><p>This scoring workspace is available to active Admins only.</p></section>
  const [rules, questions, impact] = await Promise.all([
    payload.find({ collection: 'ktl-scoring-rules', sort: '-version', pagination: false, depth: 0, user, overrideAccess: false }),
    payload.find({ collection: 'ktl-questions', sort: 'order', pagination: false, depth: 0, user, overrideAccess: false }),
    payload.count({ collection: 'ktls', where: { and: [{ archived: { equals: false } }, { currentSubmission: { exists: true } }] }, user, overrideAccess: false }),
  ])
  const current = rules.docs[0]
  const oldSnapshot = Array.isArray(current?.questionScoring) ? current.questionScoring as Record<string, any>[] : []
  const snapshotByID = new Map(oldSnapshot.map((item) => [Number(item.questionID), item]))
  const questionScoring = questions.docs.map((question) => {
    const saved = snapshotByID.get(question.id)
    return {
      questionID: question.id,
      code: question.code,
      title: question.title,
      active: saved?.active ?? question.active ?? true,
      required: saved?.required ?? question.required ?? true,
      domain: saved?.domain ?? question.domain,
      scoreGroup: saved?.scoreGroup ?? question.scoreGroup,
      archetype: saved?.archetype ?? question.archetype,
      reverseScored: saved?.reverseScored ?? question.reverseScored ?? false,
      minimums: { lt: saved?.minimums?.lt ?? question.minimums?.lt ?? null, lmt: saved?.minimums?.lmt ?? question.minimums?.lmt ?? null, apex: saved?.minimums?.apex ?? question.minimums?.apex ?? null, edge: saved?.minimums?.edge ?? question.minimums?.edge ?? null },
    }
  })
  return <ScoringEditor
    initial={{
      influenceThreshold: current?.influenceThreshold ?? 7,
      advocacyThreshold: current?.advocacyThreshold ?? 8,
      readinessNextStage: current?.readinessNextStage ?? { lt: 10, lmt: 29, apex: 48 },
      provisional: current?.provisional ?? true,
      notes: '',
    }}
    questions={questionScoring}
    history={rules.docs.map((rule) => ({ id: rule.id, version: rule.version, label: rule.label, influenceThreshold: rule.influenceThreshold, advocacyThreshold: rule.advocacyThreshold, provisional: rule.provisional ?? true, restoredFrom: rule.restoredFrom, hasSnapshot: Array.isArray(rule.questionScoring), createdAt: rule.createdAt, notes: rule.notes }))}
    impactCount={impact.totalDocs}
  />
}
