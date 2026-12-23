import Link from 'next/link'
import { AuthShell } from '@/components/ktl/AuthShell'
import { Card } from '@/components/ui/card'
import { buttonVariants } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { redirect } from 'next/navigation'

import { getCurrentUser } from '@/lib/auth/getCurrentUser'
import { homeForRole } from '@/lib/auth/homeForRole'

export default async function HomePage() {
  const user = await getCurrentUser()
  if (user) redirect(homeForRole(user.role))

  return (
    <AuthShell>
      <Card className="w-full max-w-md gap-4 rounded-none border p-6 ring-0 sm:p-10">
        <p className="text-xs font-bold tracking-widest text-muted-foreground uppercase">Welcome</p>
        <h1 className="font-serif text-4xl">Get started</h1>
        <p className="text-sm text-muted-foreground">
          Log in or create an account to access KTL profiles and market overview.
        </p>
        <div className="grid gap-3">
          <Link
            className={cn(buttonVariants({ size: 'lg' }), 'h-10 rounded-none')}
            href="/register"
          >
            Create account
          </Link>
          <Link
            className={cn(buttonVariants({ variant: 'outline', size: 'lg' }), 'h-10 rounded-none')}
            href="/login"
          >
            Log in
          </Link>
        </div>
      </Card>
    </AuthShell>
  )
}
