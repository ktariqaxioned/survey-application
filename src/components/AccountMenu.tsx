'use client'

import { Logout } from '@/components/Logout'

type AccountMenuProps = {
  email: string
  isAdmin: boolean
  name: string
}

export function AccountMenu({ email, isAdmin, name }: AccountMenuProps) {
  const initials = name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('')

  return (
    <details className="group relative">
      <summary className="flex cursor-pointer list-none items-center gap-2 rounded-full p-1.5 pr-3 text-sm font-medium text-slate-700 transition hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 [&::-webkit-details-marker]:hidden">
        <span className="grid size-8 place-items-center rounded-full bg-teal-800 text-xs font-semibold text-white">
          {initials || 'U'}
        </span>
        <span className="max-w-36 truncate">{name}</span>
        <svg
          aria-hidden="true"
          className="size-4 text-slate-500 transition group-open:rotate-180"
          viewBox="0 0 20 20"
          fill="currentColor"
        >
          <path
            fillRule="evenodd"
            d="M5.22 7.47a.75.75 0 0 1 1.06 0L10 11.19l3.72-3.72a.75.75 0 1 1 1.06 1.06l-4.25 4.25a.75.75 0 0 1-1.06 0L5.22 8.53a.75.75 0 0 1 0-1.06Z"
            clipRule="evenodd"
          />
        </svg>
      </summary>
      <div className="absolute right-0 z-50 mt-2 w-72 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl">
        <div className="border-b border-slate-100 px-4 py-4">
          <p className="truncate font-semibold text-slate-900">{name}</p>
          <p className="mt-0.5 truncate text-sm text-slate-600">{email}</p>
          <span className="mt-3 inline-flex rounded-full bg-teal-50 px-2.5 py-1 text-xs font-medium text-teal-800">
            {isAdmin ? 'Administrator' : 'Survey respondent'}
          </span>
        </div>
        <div className="p-2">
          <Logout />
        </div>
      </div>
    </details>
  )
}
