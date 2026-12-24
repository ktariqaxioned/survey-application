import { APIError, type PayloadRequest } from 'payload'
import { relationID } from '../../access/ktl'

type Tier = 'lt' | 'lmt' | 'ascent' | 'apex' | 'edge'
type Answer = { question: unknown; level: number }
type Question = {
  id: number
  code: string
  title: string
  active?: boolean | null
  required?: boolean | null
  domain: 'gain' | 'skin' | 'both'
  scoreGroup: 'influence' | 'advocacy' | 'readiness'
  archetype: string
  reverseScored?: boolean | null
  minimums?: {
    lt?: number | null
    lmt?: number | null
    apex?: number | null
    edge?: number | null
  } | null
  answerLevels: Record<string, string>
}

const tiers: Record<Tier, 'lt' | 'lmt' | 'apex' | 'edge'> = {
  lt: 'lt',
  lmt: 'lmt',
  ascent: 'lmt',
  apex: 'apex',
  edge: 'edge',
}
const next: Record<Tier, 'lmt' | 'apex' | 'edge' | undefined> = {
  lt: 'lmt',
  lmt: 'apex',
  ascent: 'apex',
  apex: 'edge',
  edge: undefined,
}

export async function scoreKTL(
  req: PayloadRequest,
  ktl: { domain: string; tier: string },
  answers: Answer[],
  allowMissing = false,
) {
  const [questionDocs, ruleDocs] = await Promise.all([
    req.payload.find({
      collection: 'ktl-questions',
      pagination: false,
      depth: 0,
      overrideAccess: true,
      req,
    }),
    req.payload.find({
      collection: 'ktl-scoring-rules',
      sort: '-version',
      limit: 1,
      depth: 0,
      overrideAccess: true,
      req,
    }),
  ])
  const rule = ruleDocs.docs[0]
  if (!rule) throw new APIError('Scoring rules are not configured.', 400)
  const scoringSnapshot = Array.isArray(rule.questionScoring)
    ? (rule.questionScoring as Record<string, any>[])
    : []
  const scoringByID = new Map(scoringSnapshot.map((item) => [Number(item.questionID), item]))
  const questions = (questionDocs.docs as Question[])
    .map((question) => {
      const scoring = scoringByID.get(question.id)
      return scoring ? ({ ...question, ...scoring, id: question.id } as Question) : question
    })
    .filter(
      (q) =>
        q.active !== false &&
        (q.domain === 'both' || q.domain === ktl.domain || ktl.domain === 'both'),
    )
  const selected = new Map<number, number>()
  for (const answer of answers) {
    const id = relationID(answer.question)
    if (
      !id ||
      !Number.isInteger(answer.level) ||
      answer.level < 0 ||
      answer.level > 4 ||
      selected.has(id)
    )
      throw new APIError('Invalid profile answer.', 400)
    if (!allowMissing || questions.some((q) => q.id === id)) selected.set(id, answer.level)
  }
  if (
    !allowMissing &&
    (selected.size !== answers.length ||
      [...selected.keys()].some((id) => !questions.some((q) => q.id === id)))
  )
    throw new APIError('An answer does not apply to this KTL.', 400)
  const missing = questions.filter((q) => q.required && !selected.has(q.id))
  if (missing.length && !allowMissing)
    throw new APIError(`Answer required: ${missing.map((q) => q.code).join(', ')}`, 400)

  const totals = { influence: 0, advocacy: 0, readiness: 0, combined: 0 }
  const maxima = { influence: 0, advocacy: 0, readiness: 0 }
  const minimums = { influence: 0, advocacy: 0, readiness: 0, combined: 0 }
  const unmetMinimums: { name: string; score: number; minimum: number; reason: string }[] = []
  const archetypes: Record<
    string,
    {
      score: number
      maximum: number
      baseline: number
      nextBaseline: number | null
      result: string
      qualifies: boolean
    }
  > = {}
  const breakdown: {
    questionID: number
    code: string
    title: string
    level: number | null
    answerText: string | null
    points: number
    minimum: number | null
    scoreGroup: string
    archetype: string
  }[] = []
  const archetypeNames = ['trainer', 'research', 'digital', 'strategy', 'marketing', 'business']
  for (const name of archetypeNames)
    archetypes[name] = {
      score: 0,
      maximum: 0,
      baseline: 0,
      nextBaseline: null,
      result: 'not-assessed',
      qualifies: false,
    }
  let failed = false
  const tier = tiers[ktl.tier as Tier]
  if (!tier) throw new APIError('Invalid KTL tier.', 400)
  for (const q of questions) {
    const level = selected.get(q.id)
    const points = level === undefined ? 0 : q.reverseScored ? 4 - level : level
    const min = q.minimums?.[tier] ?? null
    const nextTier = next[ktl.tier as Tier]
    const nextMin = nextTier ? (q.minimums?.[nextTier] ?? null) : null
    totals[q.scoreGroup] += points
    maxima[q.scoreGroup] += 4
    if (min !== null) {
      minimums[q.scoreGroup] += min
      if (points < min) {
        failed = true
        unmetMinimums.push({
          name: q.code,
          score: points,
          minimum: min,
          reason: 'Question minimum not met',
        })
      }
    }
    const bucket = archetypes[q.archetype] ?? {
      score: 0,
      baseline: 0,
      nextBaseline: nextTier ? 0 : null,
      result: '',
      qualifies: false,
    }
    bucket.score += points
    bucket.maximum += 4
    if (min !== null) bucket.baseline += min
    if (nextTier && nextMin !== null) bucket.nextBaseline = (bucket.nextBaseline ?? 0) + nextMin
    archetypes[q.archetype] = bucket
    breakdown.push({
      questionID: q.id,
      code: q.code,
      title: q.title,
      level: level ?? null,
      answerText: level === undefined ? null : q.answerLevels[`level${level}`],
      points,
      minimum: min,
      scoreGroup: q.scoreGroup,
      archetype: q.archetype,
    })
  }
  totals.combined = totals.influence + totals.advocacy
  minimums.combined = minimums.influence + minimums.advocacy
  if (Object.entries(minimums).some(([key, value]) => totals[key as keyof typeof totals] < value))
    failed = true
  for (const key of ['influence', 'advocacy', 'readiness'] as const) {
    if (totals[key] < minimums[key])
      unmetMinimums.push({
        name: `${key[0].toUpperCase()}${key.slice(1)} total`,
        score: totals[key],
        minimum: minimums[key],
        reason: 'Combined applicable question minimums not met',
      })
  }
  if (totals.combined < minimums.combined)
    unmetMinimums.push({
      name: 'Combined total',
      score: totals.combined,
      minimum: minimums.combined,
      reason: 'Influence and Advocacy minimums combined',
    })
  for (const [name, bucket] of Object.entries(archetypes)) {
    if (!bucket.maximum || (tier === 'lt' && name === 'business')) {
      bucket.result = 'not-assessed'
      bucket.qualifies = false
      continue
    }
    bucket.result =
      bucket.score < bucket.baseline
        ? 'does-not-meet'
        : bucket.nextBaseline !== null && bucket.score >= bucket.nextBaseline
          ? 'exceeds'
          : 'meets'
    bucket.qualifies = bucket.result !== 'does-not-meet'
  }
  const improve = breakdown.filter((item) => item.minimum !== null && item.points < item.minimum)
  const strengthen = breakdown.filter((item) => {
    const upperTier = next[ktl.tier as Tier]
    const minimum = upperTier
      ? questions.find((question) => question.id === item.questionID)?.minimums?.[upperTier]
      : ktl.tier === 'edge'
        ? 4
        : null
    return minimum !== null && minimum !== undefined && item.points >= minimum
  })
  const highInfluence = totals.influence >= rule.influenceThreshold
  const highAdvocacy = totals.advocacy >= rule.advocacyThreshold
  const action = highInfluence
    ? highAdvocacy
      ? 'activate'
      : 'engage'
    : highAdvocacy
      ? 'develop'
      : 'monitor'
  const nextStage = rule.readinessNextStage?.[tier as 'lt' | 'lmt' | 'apex']
  const levelFit = failed
    ? 'does-not-meet'
    : nextStage != null && totals.readiness >= nextStage
      ? 'exceeds'
      : 'meets'
  const activityDocs = await req.payload.find({
    collection: 'ktl-activities',
    where: { active: { equals: true } },
    pagination: false,
    depth: 0,
    overrideAccess: true,
    req,
  })
  const qualifying = Object.entries(archetypes)
    .filter(([, value]) => value.qualifies)
    .map(([name]) => name)
  const domainList = ktl.domain === 'both' ? ['gain', 'skin'] : [ktl.domain]
  const suggestedActivities = activityDocs.docs
    .filter(
      (activity) =>
        qualifying.includes(activity.archetype) &&
        (activity.domain === 'both' || domainList.includes(activity.domain)),
    )
    .map((activity) => ({
      name: activity.name,
      archetype: activity.archetype,
      domain: activity.domain,
    }))
  return {
    ruleVersion: rule.version,
    scoredAt: new Date().toISOString(),
    totals,
    maxima,
    minimums,
    unmetMinimums,
    thresholds: {
      influence: rule.influenceThreshold,
      advocacy: rule.advocacyThreshold,
      readinessNextStage: nextStage ?? null,
    },
    action,
    levelFit,
    archetypes,
    breakdown,
    improve,
    strengthen,
    suggestedActivities,
    flaggedForReview: selected.get(questions.find((q) => q.code === 'P21')?.id ?? -1) === 4,
    needsUpdate: missing.length > 0,
  }
}
