'use client'

import { useTransition } from 'react'

import { logoutAction } from '@/app/(frontend)/(auth)/actions'

export function Logout() {
  const [pending, startTransition] = useTransition()

  return (
    <button
      type="button"
      className="font-medium text-teal-800 hover:underline disabled:opacity-60"
      disabled={pending}
      onClick={() => startTransition(() => logoutAction())}
    >
      {pending ? 'Logging out…' : 'Log out'}
    </button>
  )
}
