import type { ReactNode } from 'react'

export function PageShell({ children }: { children: ReactNode }) {
  return <main className="mx-auto max-w-4xl px-6 py-16 sm:px-12 sm:py-24">{children}</main>
}
