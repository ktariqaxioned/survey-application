import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { AuthUser } from '@/data/queries/auth'
import { getOverviewData } from '@/data/queries/overview'
import { getKTLDirectory } from '@/data/queries/ktls'
import { getKTLByID } from '@/data/queries/ktl-details'
import { getScoringAdminData } from '@/data/queries/scoring'
import { saveProfilingDate } from '@/data/mutations/ktls'

const mocks = vi.hoisted(() => ({
  find: vi.fn(),
  findByID: vi.fn(),
  count: vi.fn(),
  update: vi.fn(),
  requireUser: vi.fn(),
  revalidatePath: vi.fn(),
}))
vi.mock('@/data/payload', () => ({
  getPayloadClient: async () => mocks,
}))
vi.mock('@/lib/auth/requireUser', () => ({ requireUser: mocks.requireUser }))
vi.mock('next/cache', () => ({ revalidatePath: mocks.revalidatePath }))

const user = { id: 1, role: 'country', collection: 'users', active: true } as AuthUser
const admin = { ...user, role: 'admin' } as AuthUser

beforeEach(() => {
  vi.resetAllMocks()
  mocks.find.mockImplementation(async ({ collection }) => ({
    docs: collection === 'ktl-markets' ? [{ id: 12, name: 'India' }] : [],
    totalDocs: 0,
    totalPages: 1,
  }))
  mocks.findByID.mockResolvedValue(user)
  mocks.count.mockResolvedValue({ totalDocs: 0 })
  mocks.requireUser.mockResolvedValue(user)
})

describe('server data access layer', () => {
  it('applies user access and the selected market to overview queries', async () => {
    const data = await getOverviewData(user, {})
    expect(data.selected).toBe(12)
    for (const [options] of mocks.find.mock.calls) {
      expect(options).toMatchObject({ user, overrideAccess: false })
      if (options.collection === 'ktls') {
        expect(options.where.and).toContainEqual({ market: { equals: 12 } })
      }
    }
  })

  it('restricts directory queries to the current user and search filters', async () => {
    const data = await getKTLDirectory(user, { market: '12', page: '2', sort: '-name' })
    expect(data).toMatchObject({ page: 2, query: { market: '12', sort: '-name' } })
    expect(mocks.find).toHaveBeenCalledWith(
      expect.objectContaining({
        collection: 'ktls',
        user,
        overrideAccess: false,
        page: 2,
        where: { and: [{ archived: { equals: false } }, { market: { equals: 12 } }] },
      }),
    )
  })

  it('does not list profiles when the current user is no longer active', async () => {
    mocks.findByID.mockResolvedValue({ ...user, active: false })
    expect(await getKTLDirectory(user, {})).toBeNull()
    expect(mocks.find).not.toHaveBeenCalled()
  })

  it('enforces Payload access for individual KTL reads', async () => {
    await getKTLByID(user, 25, 2)
    expect(mocks.findByID).toHaveBeenCalledWith({
      collection: 'ktls',
      id: 25,
      depth: 2,
      user,
      overrideAccess: false,
    })
  })

  it('rejects non-admins and revoked admin sessions before fetching scoring configuration', async () => {
    expect(await getScoringAdminData(user)).toBeNull()
    expect(mocks.findByID).not.toHaveBeenCalled()
    expect(await getScoringAdminData(admin)).toBeNull()
    expect(mocks.find).not.toHaveBeenCalled()
  })

  it('validates mutation input and applies user access to updates', async () => {
    expect(await saveProfilingDate(0, '2026-12-23')).toHaveProperty('error')
    expect(mocks.update).not.toHaveBeenCalled()
    expect(await saveProfilingDate(25, '2026-12-23')).toEqual({
      message: 'Profiling date saved.',
    })
    expect(mocks.update).toHaveBeenCalledWith({
      collection: 'ktls',
      id: 25,
      data: { dateOfProfiling: '2026-12-23' },
      user,
      overrideAccess: false,
    })
    expect(mocks.revalidatePath).toHaveBeenCalledWith('/ktls/25')
  })
})
