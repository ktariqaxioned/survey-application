import { redirect } from 'next/navigation'
import type { ReactNode } from 'react'
import { currentUser } from '@/lib/currentUser'

export default async function AuthLayout({ children }: { children: ReactNode }) {
  if (await currentUser()) redirect('/dashboard')
  return <main className="mx-auto w-full max-w-md px-5 py-10 sm:py-16">{children}</main>
}
