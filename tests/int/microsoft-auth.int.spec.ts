import { describe, expect, it } from 'vitest'

import {
  decideMicrosoftAccount,
  isMicrosoftLoginOffered,
  microsoftAuthorizeUrl,
  microsoftCodeChallenge,
  microsoftLoginErrorMessage,
  microsoftOAuthStartUrl,
  microsoftReturnPath,
  readMicrosoftAuthConfig,
  readMicrosoftIdentity,
  safeEqual,
} from '@/lib/auth/microsoft'

const tenantId = 'aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee'
const oid = '11111111-1111-4111-8111-111111111111'

describe('Microsoft sign-in', () => {
  it('builds the S256 PKCE challenge from the RFC 7636 example', () => {
    expect(microsoftCodeChallenge('dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk')).toBe(
      'E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM',
    )
  })

  it('offers Microsoft sign-in when the Entra tenant id is set', () => {
    expect(isMicrosoftLoginOffered({ MICROSOFT_TENANT_ID: tenantId })).toBe(true)
    expect(isMicrosoftLoginOffered({ MICROSOFT_TENANT_ID: 'common' })).toBe(false)
    expect(
      readMicrosoftAuthConfig({
        MICROSOFT_TENANT_ID: tenantId,
        MICROSOFT_CLIENT_ID: 'client',
        MICROSOFT_CLIENT_SECRET: 'secret',
      }),
    ).toMatchObject({ tenantId, clientId: 'client' })
    expect(readMicrosoftAuthConfig({ MICROSOFT_TENANT_ID: tenantId })).toBeNull()
  })

  it('sends the authorize request to that tenant with PKCE', () => {
    const url = new URL(
      microsoftAuthorizeUrl({
        config: { clientId: 'client', clientSecret: 'secret', tenantId },
        redirectUri: 'http://localhost:3000/api/auth/microsoft/callback',
        state: 'state',
        nonce: 'nonce',
        codeChallenge: 'challenge',
      }),
    )

    expect(url.origin + url.pathname).toBe(
      `https://login.microsoftonline.com/${tenantId}/oauth2/v2.0/authorize`,
    )
    expect(url.searchParams.get('code_challenge_method')).toBe('S256')
    expect(url.searchParams.get('client_secret')).toBeNull()
  })

  it('accepts an ID token only for the expected tenant and nonce', () => {
    const claims = {
      tid: tenantId,
      nonce: 'nonce',
      oid,
      preferred_username: 'Ada@Example.com',
      name: 'Ada Lovelace',
    }

    expect(readMicrosoftIdentity(claims, { nonce: 'nonce', tenantId })).toEqual({
      oid,
      email: 'ada@example.com',
      name: 'Ada Lovelace',
    })
    expect(readMicrosoftIdentity(claims, { nonce: 'other', tenantId })).toBeNull()
    expect(readMicrosoftIdentity({ ...claims, tid: oid }, { nonce: 'nonce', tenantId })).toBeNull()
  })

  it('links an existing password account and keeps a different Microsoft link blocked', () => {
    const identity = { oid }
    expect(decideMicrosoftAccount(identity, null, null)).toEqual({ type: 'create' })
    expect(decideMicrosoftAccount(identity, { id: 4, active: true }, null)).toEqual({
      type: 'sign-in',
      userId: 4,
    })
    expect(
      decideMicrosoftAccount(identity, null, { id: 7, active: true, microsoftId: null }),
    ).toEqual({ type: 'link', userId: 7 })
    expect(
      decideMicrosoftAccount(identity, null, { id: 7, active: true, microsoftId: 'someone-else' }),
    ).toEqual({ type: 'conflict' })
    expect(decideMicrosoftAccount(identity, { id: 4, active: false }, null)).toEqual({
      type: 'inactive',
    })
  })

  it('only allows the admin return path and known error messages', () => {
    expect(microsoftReturnPath('/admin')).toBe('/admin')
    expect(microsoftReturnPath('https://evil.example')).toBeNull()
    expect(microsoftLoginErrorMessage('cancelled')).toBe('Microsoft sign-in was cancelled.')
    expect(microsoftLoginErrorMessage('javascript:alert(1)')).toBeUndefined()
    expect(safeEqual('abc', 'abc')).toBe(true)
    expect(safeEqual('abc', 'abcd')).toBe(false)
  })

  it('bounces OAuth start onto the configured redirect host', () => {
    const config = {
      clientId: 'client',
      clientSecret: 'secret',
      tenantId,
      redirectUri: 'http://localhost:3000/api/auth/microsoft/callback',
    }
    expect(microsoftOAuthStartUrl(config, 'http://192.168.1.185:3000/api/auth/microsoft?next=/admin')).toBe(
      'http://localhost:3000/api/auth/microsoft?next=%2Fadmin',
    )
    expect(microsoftOAuthStartUrl(config, 'http://localhost:3000/api/auth/microsoft')).toBeNull()
  })
})
