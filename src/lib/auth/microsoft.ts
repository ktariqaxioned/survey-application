import { createHash, randomBytes, timingSafeEqual } from 'node:crypto'

import { createRemoteJWKSet, jwtVerify, type JWTVerifyGetKey } from 'jose'

const tenantIdPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const oauthCookiePath = '/'
const oauthCookieMaxAge = 600

export const microsoftOAuthCookies = {
  state: 'ms-oauth-state',
  verifier: 'ms-oauth-verifier',
  nonce: 'ms-oauth-nonce',
  next: 'ms-oauth-next',
  redirect: 'ms-oauth-redirect',
} as const

export const microsoftLoginErrors = {
  cancelled: 'Microsoft sign-in was cancelled.',
  failed: 'Microsoft sign-in could not be completed. Try again.',
  inactive: 'This account is inactive.',
  locked: 'This account is temporarily locked.',
  conflict:
    'This email is already linked to a different Microsoft account. Sign in with your password.',
  unconfigured: 'Microsoft sign-in is not set up yet. Add the app client ID and secret.',
} as const

export type MicrosoftLoginErrorCode = keyof typeof microsoftLoginErrors

export type MicrosoftAuthConfig = {
  clientId: string
  clientSecret: string
  tenantId: string
  redirectUri?: string
}

export type MicrosoftIdentity = {
  oid: string
  email: string
  name: string
}

export type MicrosoftAccountMatch = {
  id: number
  active?: boolean | null
  microsoftId?: string | null
  lockUntil?: string | null
}

export type MicrosoftAccountDecision =
  | { type: 'sign-in'; userId: number }
  | { type: 'link'; userId: number }
  | { type: 'create' }
  | { type: 'inactive' }
  | { type: 'locked' }
  | { type: 'conflict' }

const jwksByTenant = new Map<string, JWTVerifyGetKey>()

type MicrosoftEnv = {
  MICROSOFT_TENANT_ID?: string
  MICROSOFT_CLIENT_ID?: string
  MICROSOFT_CLIENT_SECRET?: string
  MICROSOFT_REDIRECT_URI?: string
}

export function microsoftLoginErrorMessage(code: string | undefined): string | undefined {
  if (!code || !(code in microsoftLoginErrors)) return undefined
  return microsoftLoginErrors[code as MicrosoftLoginErrorCode]
}

export function isMicrosoftLoginOffered(env: MicrosoftEnv = currentMicrosoftEnv()): boolean {
  const tenantId = env.MICROSOFT_TENANT_ID?.trim()
  return Boolean(tenantId && tenantIdPattern.test(tenantId))
}

export function readMicrosoftAuthConfig(env: MicrosoftEnv = currentMicrosoftEnv()): MicrosoftAuthConfig | null {
  const clientId = env.MICROSOFT_CLIENT_ID?.trim()
  const clientSecret = env.MICROSOFT_CLIENT_SECRET?.trim()
  const tenantId = env.MICROSOFT_TENANT_ID?.trim()
  if (!clientId || !clientSecret || !tenantId || !tenantIdPattern.test(tenantId)) return null
  const redirectUri = env.MICROSOFT_REDIRECT_URI?.trim()
  return {
    clientId,
    clientSecret,
    tenantId,
    redirectUri: redirectUri || undefined,
  }
}

export function microsoftRedirectUri(config: MicrosoftAuthConfig, requestUrl: string): string {
  if (config.redirectUri) return config.redirectUri
  return new URL('/api/auth/microsoft/callback', requestUrl).href
}

/** When the configured redirect host differs from this request, bounce first so cookies stick. */
export function microsoftOAuthStartUrl(config: MicrosoftAuthConfig, requestUrl: string): string | null {
  if (!config.redirectUri) return null
  const configuredOrigin = new URL(config.redirectUri).origin
  const requestOrigin = new URL(requestUrl).origin
  if (configuredOrigin === requestOrigin) return null
  const bounce = new URL('/api/auth/microsoft', configuredOrigin)
  const next = new URL(requestUrl).searchParams.get('next')
  if (next) bounce.searchParams.set('next', next)
  return bounce.href
}

export function microsoftReturnPath(value: string | null): '/admin' | null {
  return value === '/admin' ? '/admin' : null
}

export function createMicrosoftOAuthRequest(): {
  state: string
  nonce: string
  verifier: string
  codeChallenge: string
} {
  const state = randomBytes(32).toString('base64url')
  const nonce = randomBytes(32).toString('base64url')
  const verifier = randomBytes(32).toString('base64url')
  return {
    state,
    nonce,
    verifier,
    codeChallenge: microsoftCodeChallenge(verifier),
  }
}

export function microsoftCodeChallenge(verifier: string): string {
  return createHash('sha256').update(verifier).digest('base64url')
}

export function microsoftAuthorizeUrl(args: {
  config: MicrosoftAuthConfig
  redirectUri: string
  state: string
  nonce: string
  codeChallenge: string
}): string {
  const url = new URL(
    `https://login.microsoftonline.com/${args.config.tenantId}/oauth2/v2.0/authorize`,
  )
  url.searchParams.set('client_id', args.config.clientId)
  url.searchParams.set('response_type', 'code')
  url.searchParams.set('redirect_uri', args.redirectUri)
  url.searchParams.set('response_mode', 'query')
  url.searchParams.set('scope', 'openid profile email')
  url.searchParams.set('state', args.state)
  url.searchParams.set('nonce', args.nonce)
  url.searchParams.set('code_challenge', args.codeChallenge)
  url.searchParams.set('code_challenge_method', 'S256')
  url.searchParams.set('prompt', 'select_account')
  return url.toString()
}

export function safeEqual(left: string, right: string): boolean {
  const a = Buffer.from(left)
  const b = Buffer.from(right)
  if (a.length !== b.length) return false
  return timingSafeEqual(a, b)
}

export function readRequestCookie(request: Request, name: string): string | undefined {
  const header = request.headers.get('cookie')
  if (!header) return undefined
  for (const part of header.split(';')) {
    const separator = part.indexOf('=')
    if (separator === -1) continue
    const key = part.slice(0, separator).trim()
    if (key !== name) continue
    try {
      return decodeURIComponent(part.slice(separator + 1).trim())
    } catch {
      return undefined
    }
  }
  return undefined
}

export function microsoftOAuthCookieHeader(name: string, value: string, maxAge = oauthCookieMaxAge): string {
  const secure = process.env.NODE_ENV === 'production' ? '; Secure' : ''
  return `${name}=${encodeURIComponent(value)}; HttpOnly; Path=${oauthCookiePath}; Max-Age=${maxAge}; SameSite=Lax${secure}`
}

export function clearMicrosoftOAuthCookieHeader(name: string): string {
  return microsoftOAuthCookieHeader(name, '', 0)
}

export function normalizeEmail(value: unknown): string | null {
  if (typeof value !== 'string') return null
  const email = value.trim().toLowerCase()
  if (!emailPattern.test(email) || email.length > 320) return null
  return email
}

export function readMicrosoftIdentity(
  claims: Record<string, unknown>,
  expected: { nonce: string; tenantId: string },
): MicrosoftIdentity | null {
  if (claims.tid !== expected.tenantId) return null
  if (typeof claims.nonce !== 'string' || !safeEqual(claims.nonce, expected.nonce)) return null
  if (typeof claims.oid !== 'string' || !tenantIdPattern.test(claims.oid)) return null

  const email = ['email', 'preferred_username', 'upn']
    .map((key) => normalizeEmail(claims[key]))
    .find((value): value is string => Boolean(value))
  if (!email) return null

  return { oid: claims.oid, email, name: displayName(claims, email) }
}

export function decideMicrosoftAccount(
  identity: { oid: string },
  byOid: MicrosoftAccountMatch | null,
  byEmail: MicrosoftAccountMatch | null,
  now = new Date(),
): MicrosoftAccountDecision {
  const existing = byOid ?? byEmail
  if (!existing) return { type: 'create' }
  if (existing.active === false) return { type: 'inactive' }
  if (existing.lockUntil && new Date(existing.lockUntil).getTime() > now.getTime()) {
    return { type: 'locked' }
  }
  if (byOid) return { type: 'sign-in', userId: byOid.id }
  if (byEmail?.microsoftId && byEmail.microsoftId !== identity.oid) return { type: 'conflict' }
  if (!byEmail) return { type: 'create' }
  return { type: 'link', userId: byEmail.id }
}

export async function exchangeMicrosoftCode(args: {
  config: MicrosoftAuthConfig
  code: string
  codeVerifier: string
  redirectUri: string
}): Promise<string> {
  const body = new URLSearchParams({
    client_id: args.config.clientId,
    client_secret: args.config.clientSecret,
    code: args.code,
    redirect_uri: args.redirectUri,
    grant_type: 'authorization_code',
    code_verifier: args.codeVerifier,
    scope: 'openid profile email',
  })
  const response = await fetch(
    `https://login.microsoftonline.com/${args.config.tenantId}/oauth2/v2.0/token`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body,
    },
  )
  const json: unknown = await response.json().catch(() => null)
  if (!response.ok) {
    const detail =
      json && typeof json === 'object'
        ? [
            'error' in json && typeof json.error === 'string' ? json.error : null,
            'error_description' in json && typeof json.error_description === 'string'
              ? json.error_description
              : null,
          ]
            .filter(Boolean)
            .join(': ')
        : null
    throw new Error(
      detail
        ? `Microsoft token exchange failed (${response.status}): ${detail}`
        : `Microsoft token exchange failed (${response.status})`,
    )
  }

  if (!json || typeof json !== 'object' || !('id_token' in json) || typeof json.id_token !== 'string') {
    throw new Error('Microsoft token response did not include an ID token')
  }
  return json.id_token
}

export async function verifyMicrosoftIdToken(
  idToken: string,
  config: MicrosoftAuthConfig,
): Promise<Record<string, unknown>> {
  const { payload } = await jwtVerify(idToken, jwksFor(config.tenantId), {
    audience: config.clientId,
    issuer: `https://login.microsoftonline.com/${config.tenantId}/v2.0`,
    clockTolerance: 60,
  })
  return payload
}

function currentMicrosoftEnv(): MicrosoftEnv {
  return {
    MICROSOFT_TENANT_ID: process.env.MICROSOFT_TENANT_ID,
    MICROSOFT_CLIENT_ID: process.env.MICROSOFT_CLIENT_ID,
    MICROSOFT_CLIENT_SECRET: process.env.MICROSOFT_CLIENT_SECRET,
    MICROSOFT_REDIRECT_URI: process.env.MICROSOFT_REDIRECT_URI,
  }
}

function jwksFor(tenantId: string): JWTVerifyGetKey {
  const existing = jwksByTenant.get(tenantId)
  if (existing) return existing
  const jwks = createRemoteJWKSet(
    new URL(`https://login.microsoftonline.com/${tenantId}/discovery/v2.0/keys`),
  )
  jwksByTenant.set(tenantId, jwks)
  return jwks
}

function displayName(claims: Record<string, unknown>, email: string): string {
  const full = typeof claims.name === 'string' ? claims.name.trim() : ''
  const given = typeof claims.given_name === 'string' ? claims.given_name.trim() : ''
  const family = typeof claims.family_name === 'string' ? claims.family_name.trim() : ''
  const combined = (full || [given, family].filter(Boolean).join(' ')).replace(/\s+/g, ' ').slice(0, 120)
  if (combined) return combined
  return email.split('@')[0]?.slice(0, 120) || 'Microsoft user'
}
