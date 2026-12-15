'use client'

import Link from 'next/link'
import { useState, type FormEvent } from 'react'

const inputStyle =
  'mt-2 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-base font-normal focus:outline-teal-700'

export function AuthForm({ mode }: { mode: 'login' | 'register' }) {
  const registering = mode === 'register'
  const title = registering ? 'Create account' : 'Log in'
  const [error, setError] = useState('')
  const [pending, setPending] = useState(false)
  const [created, setCreated] = useState(false)

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const email = String(form.get('email')).trim()
    const password = String(form.get('password'))
    const name = String(form.get('name') ?? '').trim()
    if (registering && !name) return setError('Enter your name.')
    if (registering && password !== form.get('confirm')) return setError('Passwords do not match.')

    setPending(true)
    setError('')
    const headers = { 'Content-Type': 'application/json' }
    try {
      if (registering) {
        const response = await fetch('/api/users', {
          method: 'POST',
          headers,
          body: JSON.stringify({ name, email, password }),
        })
        if (!response.ok)
          return setError(
            'Could not create your account. Check your details or log in if you already have an account.',
          )
        setCreated(true)
      }
      const response = await fetch('/api/users/login', {
        method: 'POST',
        headers,
        body: JSON.stringify({ email, password }),
      })
      if (!response.ok)
        return setError(
          response.status === 401
            ? 'Check your email and password.'
            : 'Unable to log in. Try again later.',
        )
      window.location.replace('/dashboard')
    } catch {
      setError('Unable to reach the server. Check your connection and try again.')
    } finally {
      setPending(false)
    }
  }

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-9">
      <h1 className="text-3xl font-semibold tracking-tight">{title}</h1>
      {created ? (
        <p className="mt-5" role="status">
          Account created. {pending ? 'Logging you in…' : 'Please log in to continue.'}
        </p>
      ) : (
        <form className="mt-7 space-y-5 text-sm font-medium" onSubmit={submit}>
          {registering && (
            <label className="block">
              Name
              <input className={inputStyle} name="name" autoComplete="name" required />
            </label>
          )}
          <label className="block">
            Email
            <input className={inputStyle} type="email" name="email" autoComplete="email" required />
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
          </label>
          {registering && (
            <label className="block">
              Confirm password
              <input
                className={inputStyle}
                type="password"
                name="confirm"
                autoComplete="new-password"
                required
              />
            </label>
          )}
          {error && (
            <p role="alert" className="text-red-700">
              {error}
            </p>
          )}
          <button
            disabled={pending}
            className="w-full rounded-lg bg-teal-800 py-3 text-base text-white hover:bg-teal-950 disabled:opacity-60"
          >
            {pending ? 'Please wait…' : title}
          </button>
        </form>
      )}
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
