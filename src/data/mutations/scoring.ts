import { getPayloadClient } from '@/data/payload'
import { getCurrentUser } from '@/data/queries/auth'

const tiers = ['lt', 'lmt', 'apex', 'edge'] as const
const groups = ['influence', 'advocacy', 'readiness'] as const
const domains = ['gain', 'skin', 'both'] as const
const archetypes = ['trainer', 'research', 'digital', 'strategy', 'marketing', 'business'] as const

type QuestionScoring = {
  questionID: number
  active: boolean
  required: boolean
  domain: (typeof domains)[number]
  scoreGroup: (typeof groups)[number]
  archetype: (typeof archetypes)[number]
  reverseScored: boolean
  minimums: Record<(typeof tiers)[number], number | null>
}
type RuleValues = {
  influenceThreshold: number
  advocacyThreshold: number
  readinessNextStage: { lt: number; lmt: number; apex: number }
  provisional: boolean
  notes: string
  questionScoring: QuestionScoring[]
  expectedCount: number
}
type Result = { ok: boolean; message: string }

async function adminContext() {
  const sessionUser = await getCurrentUser()
  if (!sessionUser) throw new Error('Admin access is required.')
  const payload = await getPayloadClient()
  const user = await payload.findByID({
    collection: 'users',
    id: sessionUser.id,
    depth: 0,
    overrideAccess: true,
  })
  if (!user || user.role !== 'admin' || user.active === false)
    throw new Error('Admin access is required.')
  return { user: { ...user, collection: 'users' as const }, payload }
}

async function impactCount(payload: Awaited<ReturnType<typeof getPayloadClient>>) {
  const result = await payload.count({
    collection: 'ktls',
    where: { and: [{ archived: { equals: false } }, { currentSubmission: { exists: true } }] },
    overrideAccess: true,
  })
  return result.totalDocs
}

function validateRule(value: RuleValues, currentQuestions: { id: number }[]): string | undefined {
  if (!Number.isInteger(value.expectedCount) || value.expectedCount < 0)
    return 'Invalid profile impact count. Reload the page before saving.'
  if (!value.readinessNextStage || typeof value.readinessNextStage !== 'object')
    return 'Readiness next-stage values are required.'
  if (!Array.isArray(value.questionScoring)) return 'Question scoring settings are required.'
  if (
    typeof value.provisional !== 'boolean' ||
    typeof value.notes !== 'string' ||
    value.notes.length > 2000
  )
    return 'Review the provisional status and change note.'
  if (
    !Number.isInteger(value.influenceThreshold) ||
    value.influenceThreshold < 0 ||
    value.influenceThreshold > 24
  )
    return 'Influence threshold must be a whole number from 0 to 24.'
  if (
    !Number.isInteger(value.advocacyThreshold) ||
    value.advocacyThreshold < 0 ||
    value.advocacyThreshold > 20
  )
    return 'Advocacy threshold must be a whole number from 0 to 20.'
  for (const [tier, threshold] of Object.entries(value.readinessNextStage)) {
    if (!Number.isInteger(threshold) || threshold < 0 || threshold > 76)
      return `${tier.toUpperCase()} Readiness threshold must be a whole number from 0 to 76.`
  }
  if (value.questionScoring.length !== currentQuestions.length)
    return 'The question mapping is incomplete. Reload the page before saving.'
  const ids = new Set(value.questionScoring.map((item) => item.questionID))
  if (
    ids.size !== currentQuestions.length ||
    currentQuestions.some((question) => !ids.has(question.id))
  )
    return 'The question mapping does not match the current question list. Reload the page before saving.'
  const maximumFor = (domain: 'gain' | 'skin', group: (typeof groups)[number]) =>
    value.questionScoring.reduce(
      (sum, question) =>
        sum +
        (question.active &&
        question.scoreGroup === group &&
        (question.domain === 'both' || question.domain === domain)
          ? 4
          : 0),
      0,
    )
  const maxInfluence = Math.max(maximumFor('gain', 'influence'), maximumFor('skin', 'influence'))
  const maxAdvocacy = Math.max(maximumFor('gain', 'advocacy'), maximumFor('skin', 'advocacy'))
  if (value.influenceThreshold > maxInfluence)
    return `Influence threshold exceeds the current applicable maximum (${maxInfluence}).`
  if (value.advocacyThreshold > maxAdvocacy)
    return `Advocacy threshold exceeds the current applicable maximum (${maxAdvocacy}).`
  for (const question of value.questionScoring) {
    if (
      typeof question.active !== 'boolean' ||
      typeof question.required !== 'boolean' ||
      typeof question.reverseScored !== 'boolean'
    )
      return `Question ${question.questionID} needs valid Active, Required, and reverse-score settings.`
    if (
      !Number.isInteger(question.questionID) ||
      !domains.includes(question.domain) ||
      !groups.includes(question.scoreGroup) ||
      !archetypes.includes(question.archetype)
    )
      return `Question ${question.questionID} has an invalid domain, score group, or archetype.`
    if (!question.minimums || typeof question.minimums !== 'object')
      return `Question ${question.questionID} needs a minimum setting for each tier.`
    for (const tier of tiers) {
      if (!(tier in question.minimums))
        return `Question ${question.questionID} needs a ${tier.toUpperCase()} minimum setting.`
      const minimum = question.minimums?.[tier]
      if (
        minimum !== null &&
        minimum !== undefined &&
        (!Number.isInteger(minimum) || minimum < 0 || minimum > 4)
      )
        return `Question ${question.questionID}: ${tier.toUpperCase()} minimum must be 0–4 or N/A.`
    }
  }
  const readinessMax = (domain: 'gain' | 'skin') =>
    value.questionScoring.reduce((sum, question) => {
      const applies = question.active && (question.domain === 'both' || question.domain === domain)
      return sum + (applies && question.scoreGroup === 'readiness' ? 4 : 0)
    }, 0)
  const maximum = Math.max(readinessMax('gain'), readinessMax('skin'))
  if (Object.values(value.readinessNextStage).some((threshold) => threshold > maximum))
    return `A Readiness next-stage value cannot exceed the current applicable Readiness maximum (${maximum}).`
  return undefined
}

async function createVersion(value: RuleValues, restoredFrom?: number): Promise<Result> {
  try {
    const { user, payload } = await adminContext()
    const count = await impactCount(payload)
    if (count !== value.expectedCount)
      return {
        ok: false,
        message: `The profile count changed from ${value.expectedCount} to ${count}. Review the impact and try again.`,
      }
    const questions = await payload.find({
      collection: 'ktl-questions',
      pagination: false,
      depth: 0,
      overrideAccess: true,
    })
    const error = validateRule(
      value,
      questions.docs.map((question) => ({ id: question.id })),
    )
    if (error) return { ok: false, message: error }
    if (!value.questionScoring.length)
      return { ok: false, message: 'No scoring questions are configured.' }
    const latest = await payload.find({
      collection: 'ktl-scoring-rules',
      sort: '-version',
      limit: 1,
      depth: 0,
      overrideAccess: true,
    })
    const source = latest.docs[0]
    const version = await payload.create({
      collection: 'ktl-scoring-rules',
      data: {
        label: restoredFrom
          ? `Restored scoring rules v${restoredFrom}`
          : `Scoring rules v${(source?.version ?? 0) + 1}`,
        version: (source?.version ?? 0) + 1,
        influenceThreshold: value.influenceThreshold,
        advocacyThreshold: value.advocacyThreshold,
        readinessNextStage: value.readinessNextStage,
        questionScoring: value.questionScoring,
        provisional: value.provisional,
        restoredFrom,
        notes: [
          value.notes,
          restoredFrom ? `Restored settings from version ${restoredFrom}.` : undefined,
        ]
          .filter(Boolean)
          .join('\n'),
      },
      user,
      overrideAccess: true,
    })
    for (const item of value.questionScoring) {
      await payload.update({
        collection: 'ktl-questions',
        id: item.questionID,
        data: {
          active: item.active,
          required: item.required,
          domain: item.domain,
          scoreGroup: item.scoreGroup,
          archetype: item.archetype,
          reverseScored: item.reverseScored,
          minimums: item.minimums,
        },
        user,
        overrideAccess: true,
        context: { ktlScoringSync: true },
      })
    }
    return {
      ok: true,
      message: `Saved version ${version.version}; recalculated ${count} current submitted profile${count === 1 ? '' : 's'}. Previous submission results remain unchanged.`,
    }
  } catch (error) {
    return {
      ok: false,
      message: error instanceof Error ? error.message : 'Unable to save scoring rules.',
    }
  }
}

export async function saveScoringAction(input: RuleValues): Promise<Result> {
  if (!input || typeof input !== 'object')
    return { ok: false, message: 'Invalid scoring submission.' }
  return createVersion(input)
}

export async function restoreScoringAction(ruleID: number, expectedCount: number): Promise<Result> {
  try {
    const { payload, user } = await adminContext()
    const rule = await payload.findByID({
      collection: 'ktl-scoring-rules',
      id: ruleID,
      user,
      depth: 0,
      overrideAccess: false,
    })
    const currentCount = await impactCount(payload)
    if (currentCount !== expectedCount)
      return {
        ok: false,
        message: `The profile count changed from ${expectedCount} to ${currentCount}. Review the impact and try again.`,
      }
    const current = await payload.find({
      collection: 'ktl-questions',
      pagination: false,
      depth: 0,
      overrideAccess: true,
    })
    const latest = await payload.find({
      collection: 'ktl-scoring-rules',
      sort: '-version',
      limit: 1,
      depth: 0,
      overrideAccess: true,
    })
    const hasSnapshot = Array.isArray(rule.questionScoring)
    const snapshot = hasSnapshot
      ? (rule.questionScoring as QuestionScoring[])
      : Array.isArray(latest.docs[0]?.questionScoring)
        ? (latest.docs[0].questionScoring as QuestionScoring[])
        : current.docs.map((question) => ({
            questionID: question.id,
            active: question.active ?? true,
            required: question.required ?? true,
            domain: question.domain,
            scoreGroup: question.scoreGroup,
            archetype: question.archetype,
            reverseScored: question.reverseScored ?? false,
            minimums: {
              lt: question.minimums?.lt ?? null,
              lmt: question.minimums?.lmt ?? null,
              apex: question.minimums?.apex ?? null,
              edge: question.minimums?.edge ?? null,
            },
          }))
    return createVersion(
      {
        influenceThreshold: rule.influenceThreshold,
        advocacyThreshold: rule.advocacyThreshold,
        readinessNextStage: rule.readinessNextStage,
        provisional: rule.provisional ?? true,
        notes: hasSnapshot
          ? `Restoring prior rule set v${rule.version}.`
          : `Restoring thresholds from legacy rule v${rule.version}; preserving the current question mappings and minimums because this version predates question snapshots.`,
        questionScoring: snapshot,
        expectedCount,
      },
      rule.version,
    )
  } catch (error) {
    return {
      ok: false,
      message: error instanceof Error ? error.message : 'Unable to restore this rule set.',
    }
  }
}
