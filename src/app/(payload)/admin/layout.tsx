import { redirect } from 'next/navigation'
import type { ReactNode } from 'react'
import { currentUser } from '@/lib/currentUser'

export default async function AdminLayout({ children }: { children: ReactNode }) {
  const user = await currentUser()
  if (user && user.role !== 'admin') redirect('/dashboard?access=denied')
  return children
}
