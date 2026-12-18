import { randomUUID } from 'node:crypto'

import { generatePayloadCookie, getFieldsToSign, jwtSign, type Payload } from 'payload'

import type { User } from '@/payload-types'

export async function issueUserSession(payload: Payload, user: User): Promise<string> {
  const collection = payload.collections.users
  const auth = collection?.config.auth
  if (!auth) throw new Error('Users collection is not auth-enabled.')

  const now = new Date()
  const tokenExpiration = auth.tokenExpiration ?? 7200
  const sessions = Array.isArray(user.sessions) ? user.sessions : []
  const liveSessions = sessions
    .filter((session) => new Date(session.expiresAt).getTime() > now.getTime())
    .map((session) => ({
      id: session.id,
      createdAt: session.createdAt ? new Date(session.createdAt) : now,
      expiresAt: new Date(session.expiresAt),
    }))

  let sid: string | undefined
  if (auth.useSessions !== false) {
    sid = randomUUID()
    liveSessions.push({
      id: sid,
      createdAt: now,
      expiresAt: new Date(now.getTime() + tokenExpiration * 1000),
    })
  }

  await payload.db.updateOne({
    id: user.id,
    collection: 'users',
    data: {
      sessions: liveSessions,
      lastSignInAt: now.toISOString(),
    },
    returning: false,
  })

  const fieldsToSign = getFieldsToSign({
    collectionConfig: collection.config,
    email: user.email,
    sid,
    user,
  })

  const { token } = await jwtSign({
    fieldsToSign,
    secret: payload.secret,
    tokenExpiration,
  })

  return generatePayloadCookie({
    collectionAuthConfig: auth,
    cookiePrefix: payload.config.cookiePrefix,
    token,
  })
}
