import { getPayloadClient } from '@/data/payload'
import type { AuthUser } from '@/data/queries/auth'
import { permittedMarketIDs } from '@/access/ktl'

export async function getKTLByID(user: AuthUser, id: number, depth = 1) {
  const payload = await getPayloadClient()
  return payload.findByID({ collection: 'ktls', id, user, overrideAccess: false, depth })
}

export async function getKTLFormOptions(user: AuthUser, activeMarketsOnly: boolean) {
  const payload = await getPayloadClient()
  const allowed = await permittedMarketIDs({ user, payload } as never)
  const [markets, specialties, questions] = await Promise.all([
    payload.find({
      collection: 'ktl-markets',
      ...(activeMarketsOnly ? { where: { active: { equals: true } } } : {}),
      user,
      overrideAccess: false,
      depth: 0,
      limit: 500,
      sort: 'name',
    }),
    payload.find({
      collection: 'ktl-reference-lists',
      where: { and: [{ kind: { equals: 'specialty' } }, { active: { equals: true } }] },
      user,
      overrideAccess: false,
      depth: 0,
      limit: 100,
      sort: 'label',
    }),
    payload.count({
      collection: 'ktl-questions',
      where: { active: { equals: true } },
      user,
      overrideAccess: false,
    }),
  ])
  return { allowed, markets, specialties, questions }
}
