import 'server-only'
import {
  createLocalReq,
  generatePayloadCookie,
  getFieldsToSign,
  jwtSign,
  type Payload,
  type TypedUser,
} from 'payload'
import { addSessionToUser } from 'payload/shared'

import type { User } from '@/payload-types'

export async function issueUserSession(payload: Payload, user: User): Promise<string> {
  const collection = payload.collections.users
  const auth = collection?.config.auth
  if (!auth) throw new Error('Users collection is not auth-enabled.')

  const req = await createLocalReq({}, payload)
  const fresh = await payload.findByID({
    collection: 'users',
    id: user.id,
    depth: 0,
    overrideAccess: true,
    req,
  })

  const sessionUser = {
    ...fresh,
    collection: 'users',
  } as TypedUser

  const { sid } = await addSessionToUser({
    collectionConfig: collection.config,
    payload,
    req,
    user: sessionUser,
  })

  await payload.update({
    collection: 'users',
    id: fresh.id,
    data: { lastSignInAt: new Date().toISOString() },
    depth: 0,
    overrideAccess: true,
    context: { skipMicrosoftSessionHooks: true },
    req,
  })

  const fieldsToSign = getFieldsToSign({
    collectionConfig: collection.config,
    email: fresh.email,
    sid,
    user: sessionUser,
  })

  const { token } = await jwtSign({
    fieldsToSign,
    secret: payload.secret,
    tokenExpiration: auth.tokenExpiration ?? 7200,
  })

  return generatePayloadCookie({
    collectionAuthConfig: auth,
    cookiePrefix: payload.config.cookiePrefix,
    token,
  })
}
