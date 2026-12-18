import { NextResponse } from 'next/server'

import {
  clearMicrosoftOAuthCookieHeader,
  createMicrosoftOAuthRequest,
  microsoftAuthorizeUrl,
  microsoftOAuthCookieHeader,
  microsoftOAuthCookies,
  microsoftOAuthStartUrl,
  microsoftRedirectUri,
  microsoftReturnPath,
  readMicrosoftAuthConfig,
} from '@/lib/auth/microsoft'

export async function GET(request: Request) {
  const auth = readMicrosoftAuthConfig()
  if (!auth) {
    return NextResponse.redirect(new URL('/login?error=unconfigured', request.url))
  }

  const bounce = microsoftOAuthStartUrl(auth, request.url)
  if (bounce) {
    return NextResponse.redirect(bounce)
  }

  const oauth = createMicrosoftOAuthRequest()
  const redirectUri = microsoftRedirectUri(auth, request.url)
  const returnTo = microsoftReturnPath(new URL(request.url).searchParams.get('next'))
  const response = NextResponse.redirect(
    microsoftAuthorizeUrl({
      config: auth,
      redirectUri,
      state: oauth.state,
      nonce: oauth.nonce,
      codeChallenge: oauth.codeChallenge,
    }),
  )

  response.headers.append('Set-Cookie', microsoftOAuthCookieHeader(microsoftOAuthCookies.state, oauth.state))
  response.headers.append(
    'Set-Cookie',
    microsoftOAuthCookieHeader(microsoftOAuthCookies.verifier, oauth.verifier),
  )
  response.headers.append('Set-Cookie', microsoftOAuthCookieHeader(microsoftOAuthCookies.nonce, oauth.nonce))
  response.headers.append(
    'Set-Cookie',
    microsoftOAuthCookieHeader(microsoftOAuthCookies.redirect, redirectUri),
  )
  response.headers.append(
    'Set-Cookie',
    returnTo
      ? microsoftOAuthCookieHeader(microsoftOAuthCookies.next, returnTo)
      : clearMicrosoftOAuthCookieHeader(microsoftOAuthCookies.next),
  )
  response.headers.set('Cache-Control', 'no-store')
  return response
}
