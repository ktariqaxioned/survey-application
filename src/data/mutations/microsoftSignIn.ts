import { exchangeMicrosoftCode, verifyMicrosoftIdToken } from '@/data/integrations/microsoft'
import { getPayloadClient } from '@/data/payload'
import { randomBytes } from 'node:crypto'

import { type Payload, type Where } from 'payload'

import { homeForRole } from '@/lib/auth/homeForRole'
import { issueUserSession } from '@/data/mutations/issueUserSession'
import {
  decideMicrosoftAccount,
  readMicrosoftIdentity,
  type MicrosoftAuthConfig,
  type MicrosoftLoginErrorCode,
} from '@/lib/auth/microsoft'

import type { User } from '@/payload-types'

export async function signInWithMicrosoft(args: {
  auth: MicrosoftAuthConfig
  code: string
  codeVerifier: string
  nonce: string
  redirectUri: string
  returnToAdmin: boolean
}): Promise<{ cookie: string; location: string } | { error: MicrosoftLoginErrorCode }> {
  const payload = await getPayloadClient()

  let claims: Record<string, unknown>
  try {
    const idToken = await exchangeMicrosoftCode({
      config: args.auth,
      code: args.code,
      codeVerifier: args.codeVerifier,
      redirectUri: args.redirectUri,
    })
    claims = await verifyMicrosoftIdToken(idToken, args.auth)
  } catch (error) {
    payload.logger.error({ err: error, msg: 'Microsoft sign-in failed' })
    return { error: 'failed' }
  }

  const identity = readMicrosoftIdentity(claims, {
    nonce: args.nonce,
    tenantId: args.auth.tenantId,
  })
  if (!identity) return { error: 'failed' }

  try {
    const user = await resolveMicrosoftUser(payload, identity)
    if ('error' in user) return user
    const cookie = await issueUserSession(payload, user)
    const location = args.returnToAdmin && user.role === 'admin' ? '/admin' : homeForRole(user.role)
    return { cookie, location }
  } catch (error) {
    payload.logger.error({ err: error, msg: 'Microsoft sign-in could not open a session' })
    return { error: 'failed' }
  }
}

async function resolveMicrosoftUser(
  payload: Payload,
  identity: { oid: string; email: string; name: string },
): Promise<User | { error: MicrosoftLoginErrorCode }> {
  const byOid = await findUser(payload, { microsoftId: { equals: identity.oid } })
  const byEmail = byOid ? null : await findUser(payload, { email: { equals: identity.email } })
  const decision = decideMicrosoftAccount(identity, byOid, byEmail)

  if (decision.type === 'inactive' || decision.type === 'locked' || decision.type === 'conflict') {
    return { error: decision.type }
  }
  if (decision.type === 'sign-in' || decision.type === 'link') {
    if (decision.type === 'link') {
      await payload.update({
        collection: 'users',
        id: decision.userId,
        data: { microsoftId: identity.oid },
        overrideAccess: true,
      })
    }
    const user = await findUser(payload, { id: { equals: decision.userId } })
    if (!user) return { error: 'failed' }
    return user
  }

  try {
    return await payload.create({
      collection: 'users',
      data: {
        name: identity.name,
        email: identity.email,
        password: `${randomBytes(24).toString('base64url')}Aa1`,
        role: 'user',
        active: true,
        microsoftId: identity.oid,
      },
      overrideAccess: true,
    })
  } catch (error) {
    const existing =
      (await findUser(payload, { email: { equals: identity.email } })) ??
      (await findUser(payload, { microsoftId: { equals: identity.oid } }))
    if (!existing) throw error

    const retry = decideMicrosoftAccount(
      identity,
      existing.microsoftId === identity.oid ? existing : null,
      existing,
    )
    if (retry.type === 'sign-in') return existing
    if (retry.type === 'link') {
      await payload.update({
        collection: 'users',
        id: existing.id,
        data: { microsoftId: identity.oid },
        overrideAccess: true,
      })
      return (await findUser(payload, { id: { equals: existing.id } })) ?? existing
    }
    if (retry.type === 'inactive' || retry.type === 'locked' || retry.type === 'conflict') {
      return { error: retry.type }
    }
    throw error
  }
}

async function findUser(payload: Payload, where: Where): Promise<User | null> {
  const result = await payload.find({
    collection: 'users',
    where,
    limit: 1,
    depth: 0,
    overrideAccess: true,
    pagination: false,
  })
  return result.docs[0] ?? null
}
