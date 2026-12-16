import type { ReactNode } from 'react'

export function PageShell({ children }: { children: ReactNode }) {
  return <main className="mx-auto max-w-[1440px] px-5 py-8 sm:px-8 sm:py-10">{children}</main>
}
