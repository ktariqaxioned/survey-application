'use client'

import Link from 'next/link'
import { Button, buttonVariants } from '@/components/ui/button'
import { cn } from '@/lib/utils'

export function PrintControls({ id }: { id: number }) {
  return (
    <div className="mb-5 flex flex-wrap justify-between gap-3 print:hidden">
      <Link
        href={`/ktls/${id}`}
        className={cn(buttonVariants({ variant: 'outline', size: 'lg' }), 'rounded-none')}
      >
        ← Back to dashboard
      </Link>
      <Button size="lg" className="rounded-none" onClick={() => window.print()}>
        Print / Save as PDF
      </Button>
    </div>
  )
}
