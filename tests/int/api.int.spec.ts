import { randomUUID } from 'node:crypto'
import { getPayload, handleEndpoints, type Payload } from 'payload'
import config from '@/payload.config'

import { afterAll, beforeAll, describe, expect, it } from 'vitest'

import type { User } from '@/payload-types'

let payload: Payload
const userIDs: number[] = []
const mediaIDs: number[] = []

function userData() {
  return { name: 'Test User', email: `${randomUUID()}@example.test`, password: 'test-password' }
}

function postUser(path: string, data: ReturnType<typeof userData> & { role: 'admin' }) {
  return handleEndpoints({
    config,
    request: new Request(`http://localhost:3000/api/users${path}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    }),
  })
}

describe('API', () => {
  beforeAll(async () => {
    const payloadConfig = await config
    payload = await getPayload({ config: payloadConfig })
  })

  afterAll(async () => {
    if (!payload) return
    for (const id of mediaIDs) await payload.delete({ collection: 'media', id })
    for (const id of userIDs) await payload.delete({ collection: 'users', id })
    await payload.destroy()
  })

  it('blocks the built-in first-registration endpoint', async () => {
    const response = await postUser('/first-register', { ...userData(), role: 'admin' })
    expect(response.status).toBe(403)
    expect(await response.json()).toMatchObject({
      message: 'Use the local admin bootstrap command.',
    })
  })

  it('keeps public registration and self-service updates at the user role', async () => {
    const response = await postUser('', { ...userData(), role: 'admin' })
    expect(response.status).toBe(201)
    const { doc } = (await response.json()) as { doc: User }
    userIDs.push(doc.id)
    expect(doc.role).toBe('user')

    const user = { ...doc, collection: 'users' as const }
    const other = await payload.create({
      collection: 'users',
      data: { ...userData(), role: 'user' },
    })
    userIDs.push(other.id)

    const accounts = await payload.find({ collection: 'users', user, overrideAccess: false })
    expect(accounts.docs.map(({ id }) => id)).toEqual([user.id])
    await expect(
      payload.update({
        collection: 'users',
        id: other.id,
        data: { name: 'Unauthorized change' },
        user,
        overrideAccess: false,
      }),
    ).rejects.toThrow()

    const updated = await payload.update({
      collection: 'users',
      id: user.id,
      data: { name: 'Updated Name', role: 'admin' },
      user,
      overrideAccess: false,
    })
    expect(updated).toMatchObject({ name: 'Updated Name', role: 'user' })
  })

  it('assigns uploads to the uploader and limits access to the owner and admins', async () => {
    const [owner, other, admin] = await Promise.all(
      (['user', 'user', 'admin'] as const).map(async (role) => {
        const account = await payload.create({
          collection: 'users',
          data: { ...userData(), role },
          context: role === 'admin' ? { allowAdminRole: true } : undefined,
        })
        userIDs.push(account.id)
        return { ...account, collection: 'users' as const }
      }),
    )

    const file = Buffer.from('Media ownership test')
    const upload = await payload.create({
      collection: 'media',
      data: { alt: 'Media ownership test', owner: other.id },
      file: { data: file, mimetype: 'text/plain', name: `${randomUUID()}.txt`, size: file.length },
      user: owner,
      overrideAccess: false,
      depth: 0,
    })
    mediaIDs.push(upload.id)
    expect(upload.owner).toBe(owner.id)

    const updated = await payload.update({
      collection: 'media',
      id: upload.id,
      data: { alt: 'Updated description', owner: other.id },
      user: owner,
      overrideAccess: false,
      depth: 0,
    })
    expect(updated).toMatchObject({ alt: 'Updated description', owner: owner.id })

    const readUpload = (user?: typeof owner) =>
      payload.findByID({ collection: 'media', id: upload.id, user, overrideAccess: false })
    await expect(readUpload()).rejects.toThrow()
    await expect(readUpload(other)).rejects.toThrow()
    await expect(readUpload(owner)).resolves.toMatchObject({ id: upload.id })
    await expect(readUpload(admin)).resolves.toMatchObject({ id: upload.id })
  })
})
