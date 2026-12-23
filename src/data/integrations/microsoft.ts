import 'server-only'
import { createRemoteJWKSet, jwtVerify, type JWTVerifyGetKey } from 'jose'
import type { MicrosoftAuthConfig } from '@/lib/auth/microsoft'

const jwksByTenant = new Map<string, JWTVerifyGetKey>()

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

  if (
    !json ||
    typeof json !== 'object' ||
    !('id_token' in json) ||
    typeof json.id_token !== 'string'
  ) {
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

function jwksFor(tenantId: string): JWTVerifyGetKey {
  const existing = jwksByTenant.get(tenantId)
  if (existing) return existing
  const jwks = createRemoteJWKSet(
    new URL(`https://login.microsoftonline.com/${tenantId}/discovery/v2.0/keys`),
  )
  jwksByTenant.set(tenantId, jwks)
  return jwks
}
