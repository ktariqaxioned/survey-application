'use client'

import Link from 'next/link'
import { useActionState } from 'react'

import {
  loginAction,
  registerAction,
  type AuthActionState,
} from '@/app/(frontend)/(auth)/actions'

const initialState: AuthActionState = {}

export function AuthForm({
  mode,
  notice,
  alert,
  microsoftEnabled = false,
}: {
  mode: 'login' | 'register'
  notice?: string
  alert?: string
  microsoftEnabled?: boolean
}) {
  const registering = mode === 'register'
  const title = registering ? 'Create account' : 'Log in'
  const action = registering ? registerAction : loginAction
  const [state, formAction, pending] = useActionState(action, initialState)

  return (
    <section className="hub-auth-panel">
      <p className="hub-kicker">{registering ? 'Welcome' : 'Sign in'}</p>
      <h1>{title}</h1>
      <p className="hub-muted">
        {registering
          ? 'Create an account to access KTL profiles and market overview.'
          : 'Use your Microsoft account or email and password.'}
      </p>

      {notice && (
        <p role="status" className="hub-auth-notice">
          {notice}
        </p>
      )}
      {alert && (
        <p role="alert" className="hub-auth-alert">
          {alert}
        </p>
      )}

      {!registering && microsoftEnabled && (
        <div className="hub-auth-microsoft">
          <a href="/api/auth/microsoft" className="hub-button hub-button-outline hub-auth-full">
            <MicrosoftMark />
            Sign in with Microsoft
          </a>
          <p className="hub-auth-divider">
            <span>or continue with email</span>
          </p>
        </div>
      )}

      <form className="hub-auth-form" action={formAction}>
        {registering && (
          <label className="hub-auth-field">
            Full name
            <input name="name" autoComplete="name" required />
            {state.fieldErrors?.name && <span>{state.fieldErrors.name}</span>}
          </label>
        )}
        <label className="hub-auth-field">
          Email
          <input type="email" name="email" autoComplete="email" required />
          {state.fieldErrors?.email && <span>{state.fieldErrors.email}</span>}
        </label>
        <label className="hub-auth-field">
          Password
          <input
            type="password"
            name="password"
            autoComplete={registering ? 'new-password' : 'current-password'}
            required
          />
          {state.fieldErrors?.password && <span>{state.fieldErrors.password}</span>}
          {registering && (
            <em>At least 8 characters, with a letter and a number.</em>
          )}
        </label>
        {registering && (
          <label className="hub-auth-field">
            Confirm password
            <input
              type="password"
              name="confirmPassword"
              autoComplete="new-password"
              required
            />
            {state.fieldErrors?.confirmPassword && (
              <span>{state.fieldErrors.confirmPassword}</span>
            )}
          </label>
        )}
        {state.error && (
          <p role="alert" className="hub-auth-alert">
            {state.error}
          </p>
        )}
        <button disabled={pending} className="hub-button hub-auth-full" type="submit">
          {pending ? 'Please wait…' : title}
        </button>
      </form>

      <p className="hub-auth-switch">
        {registering ? 'Already have an account?' : 'New here?'}{' '}
        <Link className="hub-text-link" href={registering ? '/login' : '/register'}>
          {registering ? 'Log in' : 'Create account'}
        </Link>
      </p>
    </section>
  )
}

function MicrosoftMark() {
  return (
    <svg aria-hidden="true" width="16" height="16" viewBox="0 0 21 21">
      <rect x="1" y="1" width="9" height="9" fill="#f25022" />
      <rect x="11" y="1" width="9" height="9" fill="#7fba00" />
      <rect x="1" y="11" width="9" height="9" fill="#00a4ef" />
      <rect x="11" y="11" width="9" height="9" fill="#ffb900" />
    </svg>
  )
}
