import { getPayloadClient } from '@/data/payload'
import type { AuthUser } from '@/data/queries/auth'

export async function getPrintSubmission(user: AuthUser, id: number) {
  const payload = await getPayloadClient()
  const submissions = await payload.find({
    collection: 'ktl-submissions',
    where: { ktl: { equals: id } },
    user,
    overrideAccess: false,
    depth: 1,
    limit: 1,
    sort: '-submittedAt',
  })
  return submissions
}

export async function getPrintReferenceData(user: AuthUser) {
  const payload = await getPayloadClient()
  const [archetypeDocs, actionDocs] = await Promise.all([
    payload.find({
      collection: 'ktl-archetypes',
      where: { active: { equals: true } },
      pagination: false,
      depth: 0,
      user,
      overrideAccess: false,
    }),
    payload.find({
      collection: 'ktl-actions',
      where: { active: { equals: true } },
      pagination: false,
      depth: 0,
      user,
      overrideAccess: false,
    }),
  ])
  return { archetypeDocs, actionDocs }
}
