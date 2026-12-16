import { APIError, type Access, type PayloadRequest, type Where } from 'payload'

type KTLRole = 'country' | 'regional' | 'global' | 'admin' | 'user'
type ScopedUser = {
  id: number
  role?: KTLRole
  active?: boolean
  markets?: (number | { id: number })[]
  regions?: (number | { id: number })[]
}

export const relationID = (value: unknown): number | undefined => {
  const id = typeof value === 'object' && value !== null && 'id' in value ? value.id : value
  const number = Number(id)
  return Number.isSafeInteger(number) && number > 0 ? number : undefined
}

const ids = (values: ScopedUser['markets']): number[] =>
  (values ?? []).map(relationID).filter((id): id is number => id !== undefined)

export const ktlUser = (req: PayloadRequest): ScopedUser | undefined => {
  const user = req.user as ScopedUser | null
  return user &&
    user.active !== false &&
    ['country', 'regional', 'global', 'admin'].includes(user.role ?? '')
    ? user
    : undefined
}

export async function currentKTLUser(req: PayloadRequest): Promise<ScopedUser | undefined> {
  const sessionUser = req.user as ScopedUser | null
  if (!sessionUser?.id) return undefined
  try {
    const user = await req.payload.findByID({ collection: 'users', id: sessionUser.id, depth: 0, overrideAccess: true, req }) as ScopedUser
    return user.active !== false && ['country', 'regional', 'global', 'admin'].includes(user.role ?? '') ? user : undefined
  } catch { return undefined }
}

export const adminOnly: Access = async ({ req }) => (await currentKTLUser(req))?.role === 'admin'

export async function permittedMarketIDs(req: PayloadRequest): Promise<number[] | true> {
  const user = await currentKTLUser(req)
  if (!user) return []
  if (user.role === 'admin' || user.role === 'global') return true
  if (user.role === 'country') return ids(user.markets)
  const regionIDs = ids(user.regions)
  if (!regionIDs.length) return []
  const markets = await req.payload.find({
    collection: 'ktl-markets',
    where: { region: { in: regionIDs } },
    pagination: false,
    depth: 0,
    overrideAccess: true,
    req,
  })
  return markets.docs.map(({ id }) => id)
}

export async function assertMarketAccess(
  req: PayloadRequest,
  marketValue: unknown,
): Promise<number> {
  const market = relationID(marketValue)
  const allowed = await permittedMarketIDs(req)
  if (!market || (allowed !== true && !allowed.includes(market))) {
    throw new APIError('You do not have access to this market.', 403)
  }
  return market
}

export const ktlRead: Access = async ({ req }) => {
  const allowed = await permittedMarketIDs(req)
  if (allowed === true) return true
  if (!allowed.length) return false
  return { market: { in: allowed } } satisfies Where
}

export const ktlRecordRead: Access = async ({ req }) => {
  const allowed = await permittedMarketIDs(req)
  if (allowed === true) return true
  if (!allowed.length) return false
  const where: Where = { and: [{ market: { in: allowed } }, { archived: { equals: false } }] }
  return where
}

export const ktlProfileRead: Access = async ({ req }) => {
  const allowed = await permittedMarketIDs(req)
  if (allowed === true) return true
  if (!allowed.length) return false
  const where: Where = { and: [{ market: { in: allowed } }, { 'ktl.archived': { equals: false } }] }
  return where
}

export const ktlWrite: Access = ktlRead
export const ktlCreate: Access = async ({ req }) => Boolean(await currentKTLUser(req))

export async function assertKTLAccess(req: PayloadRequest, ktlValue: unknown) {
  const id = relationID(ktlValue)
  if (!id) throw new APIError('Choose a KTL.', 400)
  const ktl = await req.payload.findByID({
    collection: 'ktls',
    id,
    depth: 0,
    overrideAccess: true,
    req,
  })
  await assertMarketAccess(req, ktl.market)
  if (ktl.archived) throw new APIError('This KTL is archived.', 400)
  return ktl
}
