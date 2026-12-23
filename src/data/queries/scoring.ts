import { getPayloadClient } from '@/data/payload'
import type { AuthUser } from '@/data/queries/auth'

export async function getScoringAdminData(user: AuthUser) {
  if (user.role !== 'admin') return null
  const payload = await getPayloadClient()
  const liveUser = await payload.findByID({
    collection: 'users',
    id: user.id,
    depth: 0,
    overrideAccess: true,
  })
  if (liveUser.role !== 'admin' || liveUser.active === false) return null
  const [rules, questions, impact] = await Promise.all([
    payload.find({
      collection: 'ktl-scoring-rules',
      sort: '-version',
      pagination: false,
      depth: 0,
      user,
      overrideAccess: false,
    }),
    payload.find({
      collection: 'ktl-questions',
      sort: 'order',
      pagination: false,
      depth: 0,
      user,
      overrideAccess: false,
    }),
    payload.count({
      collection: 'ktls',
      where: { and: [{ archived: { equals: false } }, { currentSubmission: { exists: true } }] },
      user,
      overrideAccess: false,
    }),
  ])
  return { rules, questions, impact }
}

/** Internal scoring configuration, used only after an authorized profile read. */
export async function getScoringRuleVersion(version: number) {
  const payload = await getPayloadClient()
  const result = await payload.find({
    collection: 'ktl-scoring-rules',
    where: { version: { equals: version } },
    limit: 1,
    depth: 0,
    overrideAccess: true,
  })
  return result.docs[0]
}
