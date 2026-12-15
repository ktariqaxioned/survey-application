'use client'

import Link from 'next/link'
import { useActionState } from 'react'

import {
  loginAction,
  registerAction,
  type AuthActionState,
} from '@/app/(frontend)/(auth)/actions'

const inputStyle =
  'mt-2 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-base font-normal focus:outline-teal-700'

const initialState: AuthActionState = {}

export function AuthForm({
  mode,
  notice,
}: {
  mode: 'login' | 'register'
  notice?: string
}) {
  const registering = mode === 'register'
  const title = registering ? 'Create account' : 'Log in'
  const action = registering ? registerAction : loginAction
  const [state, formAction, pending] = useActionState(action, initialState)

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-9">
      <h1 className="text-3xl font-semibold tracking-tight">{title}</h1>
      {notice && (
        <p role="status" className="mt-5 rounded-lg bg-teal-50 p-3 text-sm text-teal-900">
          {notice}
        </p>
      )}
      <form className="mt-7 space-y-5 text-sm font-medium" action={formAction}>
        {registering && (
          <label className="block">
            Full name
            <input className={inputStyle} name="name" autoComplete="name" required />
            {state.fieldErrors?.name && (
              <span className="mt-1 block text-red-700">{state.fieldErrors.name}</span>
            )}
          </label>
        )}
        <label className="block">
          Email
          <input className={inputStyle} type="email" name="email" autoComplete="email" required />
          {state.fieldErrors?.email && (
            <span className="mt-1 block text-red-700">{state.fieldErrors.email}</span>
          )}
        </label>
        <label className="block">
          Password
          <input
            className={inputStyle}
            type="password"
            name="password"
            autoComplete={registering ? 'new-password' : 'current-password'}
            required
          />
          {state.fieldErrors?.password && (
            <span className="mt-1 block text-red-700">{state.fieldErrors.password}</span>
          )}
          {registering && (
            <span className="mt-1 block font-normal text-slate-500">
              At least 8 characters, with a letter and a number.
            </span>
          )}
        </label>
        {registering && (
          <label className="block">
            Confirm password
            <input
              className={inputStyle}
              type="password"
              name="confirmPassword"
              autoComplete="new-password"
              required
            />
            {state.fieldErrors?.confirmPassword && (
              <span className="mt-1 block text-red-700">{state.fieldErrors.confirmPassword}</span>
            )}
          </label>
        )}
        {state.error && (
          <p role="alert" className="text-red-700">
            {state.error}
          </p>
        )}
        <button
          disabled={pending}
          className="w-full rounded-lg bg-teal-800 py-3 text-base text-white hover:bg-teal-950 disabled:opacity-60"
        >
          {pending ? 'Please wait…' : title}
        </button>
      </form>
      <p className="mt-6 text-center text-sm text-slate-600">
        {registering ? 'Already have an account?' : 'New here?'}{' '}
        <Link
          className="font-semibold text-teal-800 hover:underline"
          href={registering ? '/login' : '/register'}
        >
          {registering ? 'Log in' : 'Create account'}
        </Link>
      </p>
    </section>
  )
}
