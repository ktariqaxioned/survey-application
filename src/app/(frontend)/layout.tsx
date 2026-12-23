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
      <body className="bg-background text-foreground antialiased print:bg-white print:[print-color-adjust:exact] motion-reduce:scroll-auto">
        {children}
      </body>
    </html>
  )
}
