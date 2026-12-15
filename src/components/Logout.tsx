'use client'

import { useState } from 'react'

export function Logout() {
  const [pending, setPending] = useState(false)
  const [failed, setFailed] = useState(false)

  async function logout() {
    setPending(true)
    setFailed(false)
    try {
      const response = await fetch('/api/users/logout', { method: 'POST' })
      if (response.ok || response.status === 401) {
        window.location.replace('/login')
        return
      }
    } catch {
      // Keep the action available if the server could not be reached.
    }
    setPending(false)
    setFailed(true)
  }

  return (
    <div className="text-right">
      <button
        type="button"
        className="font-medium text-teal-800 hover:underline"
        disabled={pending}
        onClick={logout}
      >
        {pending ? 'Logging out…' : 'Log out'}
      </button>
      {failed && (
        <p role="alert" className="text-sm text-red-700">
          Logout failed. Try again.
        </p>
      )}
    </div>
  )
}
