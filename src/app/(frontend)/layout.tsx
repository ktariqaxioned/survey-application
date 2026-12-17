import type { Metadata } from 'next'
import type { ReactNode } from 'react'

import { site } from '@/lib/site'
import './globals.css'
import './ktl-workspace.css'

export const metadata: Metadata = {
  title: site.title,
  description: site.description,
}

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body className="bg-slate-50 text-slate-950 antialiased">{children}</body>
    </html>
  )
}
