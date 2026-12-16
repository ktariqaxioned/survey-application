import { randomUUID } from 'node:crypto'
import { getPayload, type Payload } from 'payload'
import config from '@/payload.config'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { relationID } from '@/access/ktl'

let payload: Payload
const created: {
  collection:
    'users' | 'ktl-regions' | 'ktl-markets' | 'ktl-reference-lists' | 'ktls' | 'ktl-profile-drafts'
  id: number
}[] = []
const nonce = randomUUID()

describe('KTL market scope', () => {
  beforeAll(async () => {
    payload = await getPayload({ config: await config })
  })
  afterAll(async () => {
    if (!payload) return
    for (const { collection, id } of created.reverse()) {
      await payload.delete({ collection, id, overrideAccess: true })
    }
    await payload.destroy()
  })

  it('enforces scope on KTLs, drafts and a market move', async () => {
    const admin = await payload.create({
      collection: 'users',
      data: {
        name: 'KTL Test Admin',
        email: `${nonce}-admin@example.test`,
        password: 'test-password',
        role: 'admin',
      },
      context: { allowAdminRole: true },
    })
    created.push({ collection: 'users', id: admin.id })
    const adminUser = { ...admin, collection: 'users' as const }
    const regionA = await payload.create({
      collection: 'ktl-regions',
      data: { name: `${nonce}-A`, active: true },
      user: adminUser,
    })
    const regionB = await payload.create({
      collection: 'ktl-regions',
      data: { name: `${nonce}-B`, active: true },
      user: adminUser,
    })
    created.push(
      { collection: 'ktl-regions', id: regionA.id },
      { collection: 'ktl-regions', id: regionB.id },
    )
    const marketA = await payload.create({
      collection: 'ktl-markets',
      data: { name: `${nonce}-A`, region: regionA.id, active: true },
      user: adminUser,
    })
    const marketB = await payload.create({
      collection: 'ktl-markets',
      data: { name: `${nonce}-B`, region: regionB.id, active: true },
      user: adminUser,
    })
    created.push(
      { collection: 'ktl-markets', id: marketA.id },
      { collection: 'ktl-markets', id: marketB.id },
    )
    const specialty = await payload.create({
      collection: 'ktl-reference-lists',
      data: { kind: 'specialty', label: `${nonce}-specialty`, active: true },
      user: adminUser,
    })
    created.push({ collection: 'ktl-reference-lists', id: specialty.id })

    const makeUser = async (
      name: string,
      role: 'country' | 'regional' | 'global',
      markets?: number[],
      regions?: number[],
    ) => {
      const doc = await payload.create({
        collection: 'users',
        data: {
          name,
          email: `${nonce}-${name}@example.test`,
          password: 'test-password',
          role,
          markets,
          regions,
        },
        user: adminUser,
        overrideAccess: false,
      })
      created.push({ collection: 'users', id: doc.id })
      return { ...doc, collection: 'users' as const }
    }
    const countryA = await makeUser('country-a', 'country', [marketA.id])
    const countryB = await makeUser('country-b', 'country', [marketB.id])
    const regionalA = await makeUser('regional-a', 'regional', undefined, [regionA.id])
    const global = await makeUser('global', 'global')

    const ktl = await payload.create({
      collection: 'ktls',
      user: countryA,
      overrideAccess: false,
      data: {
        name: `${nonce}-Synthetic KTL`,
        specialty: specialty.id,
        market: marketA.id,
        institution: 'Test institution',
        domain: 'gain',
        tier: 'lt',
        dateOfProfiling: new Date().toISOString(),
        profileStatus: 'not-started',
      },
    })
    created.push({ collection: 'ktls', id: ktl.id })
    const read = (user: typeof countryA) =>
      payload.findByID({ collection: 'ktls', id: ktl.id, user, overrideAccess: false, depth: 0 })
    await expect(read(countryA)).resolves.toMatchObject({ id: ktl.id })
    await expect(read(regionalA)).resolves.toMatchObject({ id: ktl.id })
    await expect(read(global)).resolves.toMatchObject({ id: ktl.id })
    await expect(read(countryB)).rejects.toThrow()
    await expect(
      payload.update({
        collection: 'ktls',
        id: ktl.id,
        data: { name: 'Forbidden' },
        user: countryB,
        overrideAccess: false,
      }),
    ).rejects.toThrow()
    await expect(
      payload.create({
        collection: 'ktls',
        user: countryA,
        overrideAccess: false,
        data: {
          name: 'Wrong market',
          specialty: specialty.id,
          market: marketB.id,
          institution: 'Test',
          domain: 'skin',
          tier: 'lt',
          dateOfProfiling: new Date().toISOString(),
          profileStatus: 'not-started',
        },
      }),
    ).rejects.toThrow()

    const draft = await payload.create({
      collection: 'ktl-profile-drafts',
      user: countryA,
      overrideAccess: false,
      data: { ktl: ktl.id, market: marketB.id, editor: countryB.id, answers: [] },
    })
    created.push({ collection: 'ktl-profile-drafts', id: draft.id })
    expect(relationID(draft.market)).toBe(marketA.id)
    expect(relationID(draft.editor)).toBe(countryA.id)
    await expect(
      payload.findByID({
        collection: 'ktl-profile-drafts',
        id: draft.id,
        user: countryB,
        overrideAccess: false,
      }),
    ).rejects.toThrow()

    await payload.update({
      collection: 'ktls',
      id: ktl.id,
      data: { market: marketB.id },
      user: adminUser,
      overrideAccess: false,
    })
    await expect(read(countryA)).rejects.toThrow()
    await expect(read(regionalA)).rejects.toThrow()
    await expect(read(countryB)).resolves.toMatchObject({ id: ktl.id })
    await expect(
      payload.findByID({
        collection: 'ktl-profile-drafts',
        id: draft.id,
        user: countryB,
        overrideAccess: false,
      }),
    ).resolves.toMatchObject({ id: draft.id })
    await payload.update({
      collection: 'ktls',
      id: ktl.id,
      data: { archived: true },
      user: adminUser,
      overrideAccess: false,
    })
    await expect(read(countryB)).rejects.toThrow()
    await expect(
      payload.findByID({
        collection: 'ktl-profile-drafts',
        id: draft.id,
        user: countryB,
        overrideAccess: false,
      }),
    ).rejects.toThrow()
    await expect(
      payload.findByID({ collection: 'ktls', id: ktl.id, user: adminUser, overrideAccess: false }),
    ).resolves.toMatchObject({ id: ktl.id })
  })
})
