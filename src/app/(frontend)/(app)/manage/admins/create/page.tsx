import Link from 'next/link'

import { CreateAdminForm } from '@/components/CreateAdminForm'
import { requireAdmin } from '@/lib/auth/requireAdmin'

export const metadata = { title: 'Create admin' }

export default async function CreateAdminPage() {
  await requireAdmin()

  return (
    <>
      <p className="mb-4">
        <Link href="/manage/admins" className="text-sm font-medium text-teal-800 hover:underline">
          ← Back to administrators
        </Link>
      </p>
      <h1 className="text-4xl font-semibold tracking-tight">Create administrator</h1>
      <p className="mt-3 text-slate-600">
        Create an additional administrator account. The role is assigned on the server and cannot be
        changed from this form.
      </p>
      <CreateAdminForm />
    </>
  )
}
