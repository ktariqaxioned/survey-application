import Link from 'next/link'
import { buttonVariants } from '@/components/ui/button'
import { NativeSelect } from '@/components/ui/native-select'
import { ActionBadge, DomainBadge, TierBadge } from '@/components/ktl/StatusBadges'
import { ProfileCard, FitBadge, quadrantTileColors } from '@/components/ktl/ProfileUi'
import { cn } from '@/lib/utils'
import config from '@payload-config'
import { notFound } from 'next/navigation'
import { getPayload } from 'payload'
import { requireUser } from '@/lib/auth/requireUser'
import { ktlUser, relationID } from '@/access/ktl'

export const metadata = { title: 'KTL dashboard | KTL Excellence Hub' }
const pretty = (value: string) =>
  value.replaceAll('-', ' ').replace(/\b\w/g, (letter) => letter.toUpperCase())
const archetypes = ['trainer', 'research', 'digital', 'strategy', 'marketing', 'business']
const archetypeLabel: Record<string, string> = {
  trainer: 'Trainer',
  research: 'Research Partner',
  digital: 'Digital Contributor',
  strategy: 'Strategy Adviser',
  marketing: 'Marketing Partner',
  business: 'Business Adviser',
}
const archetypeDescription: Record<string, string> = {
  trainer: 'Training, coaching, speaking and education contribution.',
  research: 'Research experience and scientific publications.',
  digital: 'Digital presence, virtual engagement and content.',
  strategy: 'Advisory, leadership and strategic relationship roles.',
  marketing: 'Portfolio experience and product launch readiness.',
  business: 'Patient journey, practice growth and clinic operations.',
}

export default async function KTLOverviewPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser()
  if (!ktlUser({ user } as never))
    return (
      <ProfileCard>
        <h1>Access unavailable</h1>
        <Link href="/ktls">Return to KTL list</Link>
      </ProfileCard>
    )
  const { id: rawID } = await params
  const id = Number(rawID)
  if (!Number.isSafeInteger(id) || id < 1) notFound()
  const payload = await getPayload({ config })
  let ktl
  try {
    ktl = await payload.findByID({ collection: 'ktls', id, user, overrideAccess: false, depth: 2 })
  } catch {
    notFound()
  }
  const [drafts, submissions, questions, activities, archetypeDocs, actionDocs] = await Promise.all(
    [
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
        collection: 'ktl-questions',
        where: { active: { equals: true } },
        user,
        overrideAccess: false,
        depth: 0,
        pagination: false,
        sort: 'order',
      }),
      payload.find({
        collection: 'ktl-activities',
        where: { active: { equals: true } },
        user,
        overrideAccess: false,
        depth: 0,
        pagination: false,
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
    ],
  )
  const draft = drafts.docs[0],
    submission = submissions.docs[0]
  const archetypeLabels = {
    ...archetypeLabel,
    ...Object.fromEntries(archetypeDocs.docs.map((item) => [item.key, item.label])),
  }
  const archetypeDescriptions = Object.fromEntries(
    archetypeDocs.docs.map((item) => [item.key, item.description]),
  )
  const actionByKey = Object.fromEntries(actionDocs.docs.map((item) => [item.key, item]))
  const result =
    ktl.currentResult && typeof ktl.currentResult === 'object' && !Array.isArray(ktl.currentResult)
      ? (ktl.currentResult as Record<string, any>)
      : {}
  const fallbackRule =
    result.thresholds || !submission
      ? undefined
      : (
          await payload.find({
            collection: 'ktl-scoring-rules',
            where: { version: { equals: result.ruleVersion ?? submission?.ruleVersion } },
            limit: 1,
            depth: 0,
            overrideAccess: true,
          })
        ).docs[0]
  const actionThresholds = result.thresholds ?? {
    influence: fallbackRule?.influenceThreshold,
    advocacy: fallbackRule?.advocacyThreshold,
    readinessNextStage:
      ktl.tier === 'edge'
        ? null
        : fallbackRule?.readinessNextStage?.[ktl.tier === 'ascent' ? 'lmt' : ktl.tier],
  }
  const totals = result.totals ?? {},
    maxima = result.maxima ?? {},
    minimums = result.minimums ?? {},
    readiness = result.archetypes ?? {}
  const breakdown = Array.isArray(result.breakdown) ? result.breakdown : []
  const allowedQuestions = questions.docs.filter(
    (q) => q.domain === 'both' || q.domain === ktl.domain || ktl.domain === 'both',
  )
  const questionMap = new Map(allowedQuestions.map((q) => [q.id, q]))
  const answerByQuestion = new Map(
    (submission?.answers ?? []).map((answer) => [relationID(answer.question), answer]),
  )
  const owner =
    draft?.editor && typeof draft.editor === 'object'
      ? draft.editor.name || draft.editor.email
      : 'Another user'
  const draftMine = draft && relationID(draft.editor) === user.id
  const market = typeof ktl.market === 'object' ? ktl.market.name : 'Market'
  const specialty = typeof ktl.specialty === 'object' ? ktl.specialty.label : 'Specialty'
  const activityList = Array.isArray(result.suggestedActivities)
    ? result.suggestedActivities
    : activities.docs
        .filter(
          (activity) =>
            readiness[activity.archetype]?.qualifies &&
            (activity.domain === 'both' || activity.domain === ktl.domain || ktl.domain === 'both'),
        )
        .map((activity) => ({
          name: activity.name,
          archetype: activity.archetype,
          domain: activity.domain,
        }))
  const detail = (name: string) => breakdown.filter((item) => item.archetype === name)
  const products: [string, unknown][] = submission
    ? [
        ['Competitor products', submission.competitorProducts],
        ['Galderma Ax', submission.axProducts],
        ['Galderma Cx', submission.cxProducts],
        ['Galderma Rx', submission.rxProducts],
      ]
    : []
  const productValue = (value: unknown) =>
    Array.isArray(value) && value.length
      ? value
          .map((item) =>
            typeof item === 'object' && item && 'label' in item ? item.label : String(item),
          )
          .join(', ')
      : 'None recorded'
  const actionLabel = actionByKey[result.action]?.label ?? pretty(result.action ?? 'Unavailable')
  const fitLabel = pretty(result.levelFit ?? 'Unavailable')
  const scoredOn = result.scoredAt ?? submission?.submittedAt
  const scoreDate = scoredOn ? new Date(scoredOn).toLocaleDateString() : 'Not yet reviewed'
  const roleNames = ['trainer', 'research', 'digital', 'strategy', 'marketing', 'business']

  return (
    <div className="grid gap-5">
      <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground [&>a]:underline [&>a]:underline-offset-4">
        <Link href="/ktls">KTL profiles</Link>
        <span>/</span>
        <span>{ktl.name}</span>
      </div>
      <ProfileCard className="gap-4">
        <header className="flex flex-col justify-between gap-6 xl:flex-row [&_h1]:my-1 [&_h1]:font-serif [&_h1]:text-4xl [&_h1]:tracking-tight">
          <div>
            <p className="text-xs font-bold tracking-widest text-muted-foreground uppercase">
              KTL PROFILE
            </p>
            <h1>{ktl.name}</h1>
            <p className="text-sm text-muted-foreground [&>span]:px-1">
              {specialty} <span>·</span> {ktl.institution} <span>·</span> {market}
            </p>
            <div className="my-3 flex flex-wrap items-center gap-2">
              <DomainBadge domain={ktl.domain} />
              <TierBadge tier={ktl.tier} />
              <span className="text-sm text-muted-foreground [&>span]:font-bold">
                <span aria-hidden="true">✓</span> {pretty(ktl.profileStatus)}
              </span>
            </div>
            <p className="text-sm text-muted-foreground">
              Last profile review {scoreDate}
              {submission ? ' · scored with current rules' : ''}
            </p>
          </div>
          <div className="grid min-w-0 content-start gap-3 xl:min-w-[38%]">
            <div className="grid gap-1.5 text-xs font-semibold">
              <label htmlFor="ktl-switch">Switch KTL</label>
              <NativeSelect
                className="rounded-none"
                id="ktl-switch"
                defaultValue={String(id)}
                aria-label="Switch KTL"
              >
                <option value={String(id)}>
                  {ktl.name} · {specialty}, {market}
                </option>
              </NativeSelect>
            </div>
            <div className="flex flex-wrap gap-2 xl:justify-end">
              <Link
                className={cn(
                  buttonVariants({ variant: 'outline', size: 'lg' }),
                  'h-10 rounded-none',
                )}
                href={`/ktls/${id}/edit`}
              >
                ✎ <span>Update profile</span>
              </Link>
              <Link
                className={cn(buttonVariants({ size: 'lg' }), 'h-10 rounded-none')}
                href={`/ktls/${id}/print`}
              >
                ▣ <span>PDF preview</span>
              </Link>
            </div>
          </div>
        </header>
        {draft && (
          <div className="bg-accent p-3 text-sm" role="status">
            <strong>Profile update in progress.</strong>{' '}
            {draftMine ? 'You are editing this KTL.' : `${owner} is editing this KTL.`} Results
            below reflect the last submission.
          </div>
        )}
      </ProfileCard>
      <section
        className="flex flex-wrap items-center gap-x-4 gap-y-2 border bg-card p-3 text-sm [&>span:not(:last-child)]:border-r [&>span:not(:last-child)]:pr-4"
        aria-label="Profile status"
      >
        <ActionBadge action={result.action ?? 'unknown'} label={actionLabel} />
        <span>
          <strong>{fitLabel}</strong> tier fit
        </span>
        <span>
          {Object.values(readiness).filter((item: any) => item?.qualifies).length} of{' '}
          {roleNames.length} roles qualified
        </span>
        <span>
          Plan <strong>{(result.improve ?? []).length ? 'in progress' : 'not set'}</strong>
        </span>
        <span className="xl:ml-auto [&>a]:font-semibold [&>a]:underline [&>a]:underline-offset-4">
          Next:{' '}
          <Link href={`/ktls/${id}/profile`}>
            {submission ? 'Update the profile' : 'Complete the profile'}
          </Link>
        </span>
      </section>
      {ktl.profileStatus === 'not-started' || !submission ? (
        <ProfileCard className="gap-3 [&>p]:text-sm [&>p]:text-muted-foreground">
          <h2>Profile not submitted</h2>
          <p>Submit the questionnaire to calculate strategic importance and archetype readiness.</p>
          <Link
            className={cn(buttonVariants({ size: 'lg' }), 'w-fit rounded-none')}
            href={`/ktls/${id}/profile`}
          >
            Open questionnaire
          </Link>
        </ProfileCard>
      ) : (
        <>
          <section className="grid gap-5 xl:grid-cols-2">
            <ProfileCard>
              <p className="text-xs font-bold tracking-widest text-muted-foreground uppercase">
                Strategic importance
              </p>
              <div className="grid items-center gap-5 sm:grid-cols-[150px_minmax(0,1fr)]">
                <div
                  className="grid grid-cols-2 border border-input"
                  aria-label={`Strategic importance: ${actionLabel}`}
                >
                  {(['engage', 'activate', 'monitor', 'develop'] as const).map((action) => (
                    <span
                      key={action}
                      className={cn(
                        'min-h-[59px] p-2 text-xs',
                        quadrantTileColors[action],
                        result.action === action && 'font-bold ring-2 ring-inset ring-foreground',
                      )}
                    >
                      {actionByKey[action]?.label ?? pretty(action)}
                    </span>
                  ))}
                </div>
                <div>
                  <h2>{actionLabel}</h2>
                  <p>
                    {actionByKey[result.action]?.description ??
                      'Invest against a defined future capability or visibility need.'}
                  </p>
                  <p className="mt-2 text-sm text-muted-foreground">
                    Influence {totals.influence ?? 0} of {maxima.influence ?? 0} · Advocacy{' '}
                    {totals.advocacy ?? 0} of {maxima.advocacy ?? 0}
                  </p>
                </div>
              </div>
              <p className="text-sm text-muted-foreground">
                A decision aid, not a label. Use it with what you know about the KTL.
              </p>
              <details className="text-sm [&>summary]:w-fit [&>summary]:cursor-pointer [&>summary]:underline [&>summary]:underline-offset-4 [&>p]:mt-2 [&>p]:text-muted-foreground">
                <summary>How this is worked out</summary>
                <p>
                  Strategic importance combines influence and advocacy against the active scoring
                  thresholds.
                </p>
              </details>
            </ProfileCard>
            <ProfileCard>
              <p className="text-xs font-bold tracking-widest text-muted-foreground uppercase">
                Tier fit
              </p>
              <h2>
                {fitLabel}
                {fitLabel !== 'Unavailable' ? ` ${ktl.tier.toUpperCase()}` : ''}
              </h2>
              <p>
                {ktl.tier.toUpperCase()} classification · readiness {totals.readiness ?? 0} of{' '}
                {maxima.readiness ?? 0}.{' '}
                {result.unmetMinimums?.length
                  ? `${result.unmetMinimums.length} minimums are below target.`
                  : 'All applicable minimums are met.'}
              </p>
              <div
                className="my-3 grid grid-cols-4 border [&>span]:grid [&>span]:min-h-14 [&>span]:place-content-center [&>span]:gap-1 [&>span]:border-r [&>span:last-child]:border-r-0 [&>span]:text-center [&_strong]:text-sm [&_small]:text-xs"
                aria-label="KTL tier pathway"
              >
                {(['lt', 'lmt', 'apex', 'edge'] as const).map((tier) => (
                  <span
                    key={tier}
                    className={ktl.tier === tier ? 'bg-foreground text-background' : ''}
                  >
                    <strong>{tier.toUpperCase()}</strong>
                    <small>
                      {tier === 'lt'
                        ? 'Build'
                        : tier === 'lmt'
                          ? 'Deliver'
                          : tier === 'apex'
                            ? 'Activate'
                            : 'Co-create'}
                    </small>
                  </span>
                ))}
              </div>
              <p className="mt-2 text-sm text-muted-foreground">
                Next on the pathway:{' '}
                {ktl.tier === 'edge' ? 'EDGE, Co-create' : 'APEX, Faculty leader'}.
              </p>
              <details className="text-sm [&>summary]:w-fit [&>summary]:cursor-pointer [&>summary]:underline [&>summary]:underline-offset-4 [&>p]:mt-2 [&>p]:text-muted-foreground">
                <summary>How this is worked out</summary>
                <p>
                  Tier fit compares the current profile with the minimums configured for the active
                  scoring rules.
                </p>
              </details>
            </ProfileCard>
          </section>
          <ProfileCard>
            <header className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <p className="text-xs font-bold tracking-widest text-muted-foreground uppercase">
                  Engagement roles
                </p>
                <h2>
                  May suit{' '}
                  {roleNames
                    .filter((name) => readiness[name]?.qualifies)
                    .slice(0, 2)
                    .map((name) => archetypeLabels[name]?.toLowerCase())
                    .join(', ') || 'future partnership'}
                </h2>
              </div>
              <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground [&>span]:inline-flex [&>span]:items-center [&>span]:gap-1.5">
                <span>
                  <i className="inline-block h-2 w-5 bg-foreground" /> Average answer
                </span>
                <span>
                  <i className="inline-block h-4 w-0.5 bg-foreground" /> Baseline
                </span>
              </div>
            </header>
            <details className="text-sm [&>summary]:w-fit [&>summary]:cursor-pointer [&>summary]:underline [&>summary]:underline-offset-4 [&>p]:mt-2 [&>p]:text-muted-foreground">
              <summary>How this is worked out</summary>
              <p>
                Each role compares the submitted answer average with the role baseline for this KTL.
              </p>
            </details>
            <div className="mt-3 grid gap-5">
              {roleNames.map((name) => {
                const value = readiness[name] ?? {}
                const max = value.maximum || Math.max(detail(name).length * 4, 1)
                const percent = Math.min(100, ((value.score ?? 0) / max) * 100)
                const baselinePercent =
                  value.baseline == null ? null : Math.min(100, (value.baseline / max) * 100)
                return (
                  <div
                    className="grid grid-cols-[minmax(0,1fr)_60px] items-center gap-3 sm:grid-cols-[140px_minmax(100px,1fr)_60px] lg:grid-cols-[170px_minmax(120px,1fr)_80px]"
                    key={name}
                  >
                    <div className="grid gap-0.5 text-sm [&>span]:text-xs [&>span]:text-muted-foreground">
                      <strong>{archetypeLabels[name]}</strong>
                      <span>{value.qualifies ? 'Meets baseline' : 'Below baseline'}</span>
                    </div>
                    <div className="relative col-span-2 row-start-2 h-2.5 border bg-muted sm:col-start-2 sm:col-span-1 sm:row-start-1 [&>span]:block [&>span]:h-full [&>span]:bg-foreground [&>i]:absolute [&>i]:-top-1.5 [&>i]:h-5 [&>i]:w-0.5 [&>i]:bg-foreground">
                      <span style={{ width: `${percent}%` }} />
                      {baselinePercent != null && <i style={{ left: `${baselinePercent}%` }} />}
                    </div>
                    <div className="text-right text-xs tabular-nums text-muted-foreground">
                      {value.score ?? 0} / {max}
                    </div>
                  </div>
                )
              })}
            </div>
          </ProfileCard>
          <ProfileCard className="gap-3 [&>header]:flex [&>header]:flex-wrap [&>header]:items-center [&>header]:justify-between [&>p]:text-sm [&>ul]:grid [&>ul]:gap-2 [&_li]:flex [&_li]:flex-wrap [&_li]:justify-between [&_li]:gap-2 [&_li]:bg-orange-50 [&_li]:p-3 [&_li]:text-sm [&_li]:text-orange-800">
            <header>
              <div>
                <p className="text-xs font-semibold tracking-widest text-muted-foreground uppercase">
                  CURRENT LEVEL FIT
                </p>
                <h2>
                  {ktl.tier.toUpperCase()} · {pretty(result.levelFit ?? 'Unavailable')}
                </h2>
              </div>
              <FitBadge
                value={result.levelFit ?? 'unknown'}
                label={pretty(result.levelFit ?? 'Unavailable')}
              />
            </header>
            <p>
              Readiness {totals.readiness ?? 0}/{maxima.readiness ?? 0}
              {actionThresholds.readinessNextStage != null
                ? ` · next-stage threshold ${actionThresholds.readinessNextStage}`
                : ''}
              . Tier is a people decision; this result does not change the tier.
            </p>
            {(result.unmetMinimums ?? []).length ? (
              <ul>
                {result.unmetMinimums.map((item: any, index: number) => (
                  <li key={index}>
                    <strong>{item.name ?? item.code}</strong>
                    <span>
                      {item.score} points against a minimum of {item.minimum} ·{' '}
                      {item.reason ?? 'below current tier minimum'}
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm font-medium text-emerald-800">
                All applicable question and total minimums are met.
              </p>
            )}
          </ProfileCard>
          <ProfileCard className="[&>header]:flex [&>header]:flex-wrap [&>header]:items-center [&>header]:justify-between">
            <header>
              <div>
                <p className="text-xs font-semibold tracking-widest text-muted-foreground uppercase">
                  ENGAGEMENT ARCHETYPES
                </p>
                <h2>Readiness across six roles</h2>
              </div>
              <span>
                Qualified: {archetypes.filter((name) => readiness[name]?.qualifies).length} of 6
              </span>
            </header>
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {archetypes.map((name) => {
                const value = readiness[name] ?? {
                  score: 0,
                  maximum: 0,
                  baseline: null,
                  result: 'not-assessed',
                  qualifies: false,
                }
                const label = archetypeLabels[name]
                return (
                  <ProfileCard
                    key={name}
                    className="min-w-0 gap-2 rounded-md p-4 [&>div:first-child]:flex [&>div:first-child]:flex-wrap [&>div:first-child]:items-center [&>div:first-child]:justify-between [&>div:first-child]:gap-2 [&_h3]:font-semibold [&>strong]:text-2xl [&>strong]:tabular-nums [&_small]:text-xs [&_small]:text-muted-foreground [&>p]:text-xs [&>p]:text-muted-foreground"
                  >
                    <div>
                      <h3>{label}</h3>
                      <FitBadge value={value.result} label={pretty(value.result)} />
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {archetypeDescriptions[name] ?? archetypeDescription[name]}
                    </p>
                    <strong>
                      {value.score} <small>/ {value.maximum ?? detail(name).length * 4}</small>
                    </strong>
                    <p>
                      Current tier baseline:{' '}
                      {value.baseline == null ? 'Not assessed' : value.baseline}
                    </p>
                    {value.baseline != null && (
                      <p>
                        {value.score < value.baseline
                          ? `${value.baseline - value.score} points below baseline`
                          : value.nextBaseline != null && value.score >= value.nextBaseline
                            ? `Meets next tier baseline (${value.nextBaseline})`
                            : 'Meets current tier baseline'}
                      </p>
                    )}
                    {detail(name).length > 0 && (
                      <details className="mt-2 border-t pt-2 text-xs [&>summary]:cursor-pointer [&>summary]:font-medium [&>summary]:underline [&>ul]:mt-2 [&>ul]:grid [&>ul]:gap-2 [&_li]:flex [&_li]:justify-between [&_li]:gap-2 [&_li>strong]:shrink-0">
                        <summary>Question scores ({detail(name).length})</summary>
                        <ul>
                          {detail(name).map((q: any, index: number) => (
                            <li key={index}>
                              <span>
                                {q.code} · {q.title}
                              </span>
                              <strong>
                                {q.points}/4
                                {q.minimum == null ? ' · N/A minimum' : ` · minimum ${q.minimum}`}
                              </strong>
                            </li>
                          ))}
                        </ul>
                      </details>
                    )}
                  </ProfileCard>
                )
              })}
            </div>
          </ProfileCard>
          <section className="grid gap-4 xl:grid-cols-2">
            <ProfileCard className="gap-3 [&>header]:flex [&>header]:items-start [&>header]:justify-between [&>ul]:divide-y [&_li]:flex [&_li]:items-center [&_li]:justify-between [&_li]:gap-3 [&_li]:py-3 [&_li]:text-sm [&_li>div]:grid [&_li_span]:text-xs [&_li_span]:text-muted-foreground [&>p]:text-sm [&>p]:text-muted-foreground">
              <header>
                <div>
                  <p className="text-xs font-semibold tracking-widest text-muted-foreground uppercase">
                    READINESS PLAN
                  </p>
                  <h2>Elements to improve</h2>
                </div>
                <span>{(result.improve ?? []).length}</span>
              </header>
              {(result.improve ?? []).length ? (
                <ul>
                  {result.improve.map((item: any, index: number) => (
                    <li key={index}>
                      <div>
                        <strong>{item.title ?? item.code}</strong>
                        <span>{archetypeLabels[item.archetype] ?? pretty(item.archetype)}</span>
                      </div>
                      <span>
                        {item.points} / {item.minimum} minimum
                      </span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p>There are no recorded gaps against the applicable question minimums.</p>
              )}
            </ProfileCard>
            <ProfileCard className="gap-3 [&>header]:flex [&>header]:items-start [&>header]:justify-between [&>ul]:divide-y [&_li]:flex [&_li]:items-center [&_li]:justify-between [&_li]:gap-3 [&_li]:py-3 [&_li]:text-sm [&_li>div]:grid [&_li_span]:text-xs [&_li_span]:text-muted-foreground [&>p]:text-sm [&>p]:text-muted-foreground">
              <header>
                <div>
                  <p className="text-xs font-semibold tracking-widest text-muted-foreground uppercase">
                    READINESS PLAN
                  </p>
                  <h2>Strengths to leverage</h2>
                </div>
                <span>{(result.strengthen ?? []).length}</span>
              </header>
              {(result.strengthen ?? []).length ? (
                <ul>
                  {result.strengthen.map((item: any, index: number) => (
                    <li key={index}>
                      <div>
                        <strong>{item.title ?? item.code}</strong>
                        <span>{archetypeLabels[item.archetype] ?? pretty(item.archetype)}</span>
                      </div>
                      <span>{item.points} points</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p>
                  No questions currently meet the next tier minimum (EDGE strength requires level
                  4).
                </p>
              )}
            </ProfileCard>
          </section>
          <ProfileCard>
            <header>
              <div>
                <p className="text-xs font-semibold tracking-widest text-muted-foreground uppercase">
                  SUGGESTED ACTIVITIES
                </p>
                <h2>Ways to engage</h2>
              </div>
            </header>
            {activityList.length ? (
              <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3 [&>article]:grid [&>article]:gap-2 [&>article]:border [&>article]:p-3 [&_span]:text-xs [&_span]:text-muted-foreground [&_small]:text-xs [&_small]:text-muted-foreground">
                {activityList.map((activity: any, index: number) => (
                  <article key={`${activity.name}-${index}`}>
                    <span>{archetypeLabels[activity.archetype] ?? pretty(activity.archetype)}</span>
                    <strong>{activity.name}</strong>
                    <small>{String(activity.domain).toUpperCase()}</small>
                  </article>
                ))}
              </div>
            ) : (
              <p>
                No activities are configured for this profile’s qualified archetypes and domain yet.
              </p>
            )}
          </ProfileCard>
          <ProfileCard className="[&_dl]:grid [&_dl]:gap-4 [&_dl]:sm:grid-cols-2 [&_dt]:text-xs [&_dt]:text-muted-foreground [&_dd]:text-sm">
            <header>
              <div>
                <p className="text-xs font-semibold tracking-widest text-muted-foreground uppercase">
                  PRODUCTS IN USE
                </p>
                <h2>Portfolio selections</h2>
              </div>
            </header>
            <dl>
              {products.map(([label, value]) => (
                <div key={String(label)}>
                  <dt>{label}</dt>
                  <dd>{productValue(value)}</dd>
                </div>
              ))}
            </dl>
          </ProfileCard>
          <details className="min-w-0 overflow-hidden border bg-card [&>summary]:flex [&>summary]:cursor-pointer [&>summary]:list-none [&>summary]:items-center [&>summary]:justify-between [&>summary]:gap-3 [&>summary]:p-5 [&>summary::-webkit-details-marker]:hidden">
            <summary>
              <span>
                <p className="text-xs font-semibold tracking-widest text-muted-foreground uppercase">
                  FULL SCORE BREAKDOWN
                </p>
                <strong>Questions, answers and minimums</strong>
              </span>
              <span>Expand ↓</span>
            </summary>
            <div className="grid gap-5 p-5 pt-0 [&_h3]:mb-2 [&_h3]:font-semibold [&_small]:text-xs [&_small]:text-muted-foreground">
              {(['influence', 'advocacy', 'readiness'] as const).map((group) => {
                const items = breakdown.filter((item) => item.scoreGroup === group)
                return (
                  <section key={group}>
                    <h3>
                      {pretty(group)} · {totals[group] ?? 0}/{maxima[group] ?? 0}{' '}
                      <small>minimum {minimums[group] ?? 0}</small>
                    </h3>
                    <div className="overflow-auto [&>table]:w-full [&>table]:min-w-[640px] [&>table]:text-left [&>table]:text-xs [&_th]:border [&_th]:bg-muted [&_th]:p-2 [&_td]:border [&_td]:p-2">
                      <table>
                        <thead>
                          <tr>
                            <th>Question</th>
                            <th>Selected answer</th>
                            <th>Points</th>
                            <th>Tier minimum</th>
                            <th>Counts toward</th>
                          </tr>
                        </thead>
                        <tbody>
                          {items.map((item: any, index: number) => {
                            const saved = answerByQuestion.get(item.questionID)
                            const q = questionMap.get(item.questionID)
                            const answerText =
                              item.answerText ??
                              saved?.answerText ??
                              (q && saved
                                ? q.answerLevels[
                                    `level${saved.level}` as keyof typeof q.answerLevels
                                  ]
                                : null)
                            return (
                              <tr key={index}>
                                <td>
                                  {item.code} · {item.title}
                                </td>
                                <td>{answerText ?? 'Not answered (0)'}</td>
                                <td>{item.points} / 4</td>
                                <td>{item.minimum == null ? 'N/A' : item.minimum}</td>
                                <td>
                                  {pretty(group)} +{' '}
                                  {archetypeLabels[item.archetype] ?? pretty(item.archetype)}
                                </td>
                              </tr>
                            )
                          })}
                        </tbody>
                      </table>
                    </div>
                  </section>
                )
              })}
              <p className="text-xs text-muted-foreground">
                Current score uses rules v{result.ruleVersion ?? submission.ruleVersion}; submitted
                with rules v{submission.ruleVersion} on{' '}
                {new Date(result.scoredAt ?? submission.submittedAt).toLocaleString()}. Last
                submitted by{' '}
                {typeof submission.submittedBy === 'object'
                  ? (submission.submittedBy.name ?? submission.submittedBy.email)
                  : 'team member'}{' '}
                on {new Date(submission.submittedAt).toLocaleString()}.
              </p>
            </div>
          </details>
        </>
      )}
    </div>
  )
}
