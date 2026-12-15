import Link from 'next/link'

import { requireAdmin } from '@/lib/auth/requireAdmin'

export const metadata = { title: 'Manage' }

export default async function ManagePage() {
  const user = await requireAdmin()

  return (
    <>
      <h1 className="text-4xl font-semibold tracking-tight">Admin dashboard</h1>
      <p className="mt-3 text-slate-600">
        Signed in as {user.name || user.email}. Manage surveys and administrator accounts from here.
      </p>
      <ul className="mt-8 space-y-3">
        <li>
          <Link href="/manage/surveys" className="font-medium text-teal-800 hover:underline">
            Survey tools
          </Link>
        </li>
        <li>
          <Link href="/manage/admins" className="font-medium text-teal-800 hover:underline">
            Admin management
          </Link>
        </li>
        <li>
          <a href="/admin" className="font-medium text-teal-800 hover:underline">
            Open Payload admin panel
          </a>
        </li>
      </ul>
    </>
  )
}
