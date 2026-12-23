import type { ReactNode } from 'react'
import { WorkspaceBrand } from './WorkspaceBrand'

export function AuthShell({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-dvh bg-background text-foreground">
      <a
        href="#auth-content"
        className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:bg-card focus:p-3"
      >
        Skip to content
      </a>
      <header className="grid min-h-20 place-items-center border-b bg-card px-6 py-3">
        <WorkspaceBrand />
      </header>
      <main id="auth-content" className="grid items-start justify-items-center px-4 py-10 sm:py-16">
        {children}
      </main>
    </div>
  )
}
