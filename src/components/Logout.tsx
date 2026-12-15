'use client'

import { useTransition } from 'react'

import { logoutAction } from '@/app/(frontend)/(auth)/actions'

export function Logout() {
  const [pending, startTransition] = useTransition()

  return (
    <button
      type="button"
      className="rounded-lg px-3 py-2 text-sm font-medium text-slate-600 transition hover:bg-red-50 hover:text-red-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-600 disabled:opacity-60"
      disabled={pending}
      onClick={() => startTransition(() => logoutAction())}
    >
      {pending ? 'Logging out…' : 'Log out'}
    </button>
  )
}
