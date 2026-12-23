import { getPayloadClient } from '@/data/payload'
import type { AuthUser } from '@/data/queries/auth'

export async function getLatestSubmittedKTL(user: AuthUser) {
  const payload = await getPayloadClient()
  const latestSubmitted = await payload.find({
    collection: 'ktls',
    where: {
      and: [
        { archived: { equals: false } },
        { currentSubmission: { exists: true } },
        { profileStatus: { in: ['submitted', 'needs-update'] } },
      ],
    },
    user,
    overrideAccess: false,
    limit: 1,
    sort: '-updatedAt',
  })

  return latestSubmitted.docs[0]
}
