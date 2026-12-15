import { requireUser } from '@/lib/auth/requireUser'

export const metadata = { title: 'Dashboard' }

export default async function Dashboard() {
  const user = await requireUser()

  return (
    <>
      <h1 className="break-words text-4xl font-semibold tracking-tight">
        Welcome, {user.name || user.email}
      </h1>
      <p className="mt-3 break-words text-slate-600">{user.email}</p>
    </>
  )
}
