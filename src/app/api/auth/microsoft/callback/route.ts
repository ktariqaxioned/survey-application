import { NextResponse } from 'next/server'
import { getPayload } from 'payload'
import config from '@payload-config'

import { signInWithMicrosoft } from '@/lib/auth/microsoftSignIn'
import {
  clearMicrosoftOAuthCookieHeader,
  microsoftOAuthCookies,
  microsoftRedirectUri,
  readMicrosoftAuthConfig,
  readRequestCookie,
  safeEqual,
} from '@/lib/auth/microsoft'

const oauthCookieNames = Object.values(microsoftOAuthCookies)

function finish(request: Request, location: string, extraCookies: string[] = []) {
  const response = NextResponse.redirect(new URL(location, request.url))
  for (const name of oauthCookieNames) {
    response.headers.append('Set-Cookie', clearMicrosoftOAuthCookieHeader(name))
  }
  for (const cookie of extraCookies) response.headers.append('Set-Cookie', cookie)
  response.headers.set('Cache-Control', 'no-store')
  return response
}

export async function GET(request: Request) {
  const url = new URL(request.url)
  const auth = readMicrosoftAuthConfig()
  if (!auth) return finish(request, '/login?error=unconfigured')

  const expectedState = readRequestCookie(request, microsoftOAuthCookies.state)
  const verifier = readRequestCookie(request, microsoftOAuthCookies.verifier)
  const nonce = readRequestCookie(request, microsoftOAuthCookies.nonce)
  const savedRedirect = readRequestCookie(request, microsoftOAuthCookies.redirect)
  const returnedState = url.searchParams.get('state') ?? ''

  if (!expectedState || !verifier || !nonce || !safeEqual(expectedState, returnedState)) {
    const payload = await getPayload({ config })
    payload.logger.error({
      msg: 'Microsoft OAuth state cookies missing or mismatched',
      hasState: Boolean(expectedState),
      hasVerifier: Boolean(verifier),
      hasNonce: Boolean(nonce),
      stateMatched: Boolean(expectedState && safeEqual(expectedState, returnedState)),
      host: url.host,
    })
    return finish(request, '/login?error=failed')
  }

  const providerError = url.searchParams.get('error')
  if (providerError === 'access_denied') return finish(request, '/login?error=cancelled')
  if (providerError) return finish(request, '/login?error=failed')

  const code = url.searchParams.get('code')
  if (!code) return finish(request, '/login?error=failed')

  const result = await signInWithMicrosoft({
    auth,
    code,
    codeVerifier: verifier,
    nonce,
    redirectUri: savedRedirect || microsoftRedirectUri(auth, request.url),
    returnToAdmin: readRequestCookie(request, microsoftOAuthCookies.next) === '/admin',
  })

  if ('error' in result) return finish(request, `/login?error=${result.error}`)
  return finish(request, result.location, [result.cookie])
}
