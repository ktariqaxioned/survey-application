import { getPayloadClient } from '@/data/payload'
import type { AuthUser } from '@/data/queries/auth'

export async function getQuestionnaireData(user: AuthUser, id: number) {
  const payload = await getPayloadClient()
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
  return {
    questionResults,
    scoringQuestions,
    draftResults,
    latestSubmissionResults,
    products,
    rules,
    archetypes,
    actions,
  }
}
