import { redirect } from 'next/navigation'
import { currentUser } from '@/lib/currentUser'

export const metadata = { title: 'Dashboard' }

export default async function Dashboard({
  searchParams,
}: {
  searchParams: Promise<{ access?: string }>
}) {
  const user = await currentUser()
  if (!user) redirect('/login')

  return (
    <>
      {(await searchParams).access === 'denied' && user.role !== 'admin' && (
        <p role="alert" className="mb-6 rounded-lg bg-amber-50 p-4 text-amber-900">
          Only administrators can access the admin panel.
        </p>
      )}
      <h1 className="break-words text-4xl font-semibold tracking-tight">
        Welcome, {user.name || user.email}
      </h1>
      <p className="mt-3 break-words text-slate-600">{user.email}</p>
    </>
  )
}
