import Link from 'next/link'
import type { Metadata } from 'next'
import type { ReactNode } from 'react'

import { site } from '@/lib/site'
import './globals.css'

export const metadata: Metadata = {
  title: site.title,
  description: site.description,
}

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body className="bg-slate-50 text-slate-950 antialiased">
        <header className="border-b border-slate-200 bg-white">
          <div className="mx-auto max-w-4xl px-6 py-5 sm:px-12">
            <Link
              href="/"
              className="inline-flex items-center gap-3 text-lg font-semibold tracking-tight"
            >
              <span
                aria-hidden="true"
                className="grid size-8 place-items-center rounded-lg bg-teal-800 text-white"
              >
                ✓
              </span>
              {site.title}
            </Link>
          </div>
        </header>
        {children}
      </body>
    </html>
  )
}
