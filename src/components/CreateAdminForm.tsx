'use client'

import { useActionState } from 'react'

import {
  createAdminAction,
  type CreateAdminState,
} from '@/app/(frontend)/(app)/manage/actions'

const inputStyle =
  'mt-2 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-base font-normal focus:outline-teal-700'

const initialState: CreateAdminState = {}

export function CreateAdminForm() {
  const [state, formAction, pending] = useActionState(createAdminAction, initialState)

  return (
    <form className="mt-8 max-w-md space-y-5 text-sm font-medium" action={formAction}>
      <label className="block">
        Name
        <input className={inputStyle} name="name" autoComplete="name" required />
        {state.fieldErrors?.name && (
          <span className="mt-1 block text-red-700">{state.fieldErrors.name}</span>
        )}
      </label>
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
          autoComplete="new-password"
          required
        />
        {state.fieldErrors?.password && (
          <span className="mt-1 block text-red-700">{state.fieldErrors.password}</span>
        )}
        <span className="mt-1 block font-normal text-slate-500">
          At least 8 characters, with a letter and a number.
        </span>
      </label>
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
      {state.error && (
        <p role="alert" className="text-red-700">
          {state.error}
        </p>
      )}
      <button
        disabled={pending}
        className="rounded-lg bg-teal-800 px-5 py-3 text-base text-white hover:bg-teal-950 disabled:opacity-60"
      >
        {pending ? 'Creating…' : 'Create administrator'}
      </button>
    </form>
  )
}
