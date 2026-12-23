'use client'

import Link from 'next/link'
import { useActionState } from 'react'
import { Card } from '@/components/ui/card'
import { Button, buttonVariants } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { cn } from '@/lib/utils'

import { loginAction, registerAction, type AuthActionState } from '@/app/(frontend)/(auth)/actions'

const initialState: AuthActionState = {}

export function AuthForm({
  mode,
  notice,
  alert,
  microsoftEnabled = false,
}: {
  mode: 'login' | 'register'
  notice?: string
  alert?: string
  microsoftEnabled?: boolean
}) {
  const registering = mode === 'register'
  const title = registering ? 'Create account' : 'Log in'
  const action = registering ? registerAction : loginAction
  const [state, formAction, pending] = useActionState(action, initialState)

  return (
    <Card className="w-full max-w-md gap-4 rounded-none border p-6 ring-0 sm:p-10">
      <p className="text-xs font-bold tracking-widest text-muted-foreground uppercase">
        {registering ? 'Welcome' : 'Sign in'}
      </p>
      <h1 className="font-serif text-4xl">{title}</h1>
      <p className="text-sm text-muted-foreground">
        {registering
          ? 'Create an account to access KTL profiles and market overview.'
          : 'Use your Microsoft account or email and password.'}
      </p>

      {notice && (
        <Alert role="status">
          <AlertDescription>{notice}</AlertDescription>
        </Alert>
      )}
      {alert && (
        <Alert variant="destructive">
          <AlertDescription>{alert}</AlertDescription>
        </Alert>
      )}

      {!registering && microsoftEnabled && (
        <div className="grid gap-3">
          <a
            href="/api/auth/microsoft"
            className={cn(buttonVariants({ variant: 'outline', size: 'lg' }), 'h-10 rounded-none')}
          >
            <MicrosoftMark />
            Sign in with Microsoft
          </a>
          <p className="flex items-center gap-3 text-xs text-muted-foreground before:h-px before:flex-1 before:bg-border after:h-px after:flex-1 after:bg-border">
            <span>or continue with email</span>
          </p>
        </div>
      )}

      <form className="grid gap-4" action={formAction}>
        {registering && (
          <label className="grid gap-2 text-sm font-medium [&_em]:text-xs [&_em]:font-normal [&_em]:not-italic [&_em]:text-muted-foreground [&>span]:text-xs [&>span]:text-destructive">
            Full name
            <Input className="h-10 rounded-none" name="name" autoComplete="name" required />
            {state.fieldErrors?.name && <span>{state.fieldErrors.name}</span>}
          </label>
        )}
        <label className="grid gap-2 text-sm font-medium [&_em]:text-xs [&_em]:font-normal [&_em]:not-italic [&_em]:text-muted-foreground [&>span]:text-xs [&>span]:text-destructive">
          Email
          <Input
            className="h-10 rounded-none"
            type="email"
            name="email"
            autoComplete="email"
            required
          />
          {state.fieldErrors?.email && <span>{state.fieldErrors.email}</span>}
        </label>
        <label className="grid gap-2 text-sm font-medium [&_em]:text-xs [&_em]:font-normal [&_em]:not-italic [&_em]:text-muted-foreground [&>span]:text-xs [&>span]:text-destructive">
          Password
          <Input
            className="h-10 rounded-none"
            type="password"
            name="password"
            autoComplete={registering ? 'new-password' : 'current-password'}
            required
          />
          {state.fieldErrors?.password && <span>{state.fieldErrors.password}</span>}
          {registering && <em>At least 8 characters, with a letter and a number.</em>}
        </label>
        {registering && (
          <label className="grid gap-2 text-sm font-medium [&_em]:text-xs [&_em]:font-normal [&_em]:not-italic [&_em]:text-muted-foreground [&>span]:text-xs [&>span]:text-destructive">
            Confirm password
            <Input
              className="h-10 rounded-none"
              type="password"
              name="confirmPassword"
              autoComplete="new-password"
              required
            />
            {state.fieldErrors?.confirmPassword && <span>{state.fieldErrors.confirmPassword}</span>}
          </label>
        )}
        {state.error && (
          <Alert variant="destructive">
            <AlertDescription>{state.error}</AlertDescription>
          </Alert>
        )}
        <Button disabled={pending} className="h-10 rounded-none" type="submit">
          {pending ? 'Please wait…' : title}
        </Button>
      </form>

      <p className="text-center text-sm text-muted-foreground">
        {registering ? 'Already have an account?' : 'New here?'}{' '}
        <Link
          className="text-foreground underline underline-offset-4 hover:text-primary"
          href={registering ? '/login' : '/register'}
        >
          {registering ? 'Log in' : 'Create account'}
        </Link>
      </p>
    </Card>
  )
}

function MicrosoftMark() {
  return (
    <svg aria-hidden="true" width="16" height="16" viewBox="0 0 21 21">
      <rect x="1" y="1" width="9" height="9" fill="#f25022" />
      <rect x="11" y="1" width="9" height="9" fill="#7fba00" />
      <rect x="1" y="11" width="9" height="9" fill="#00a4ef" />
      <rect x="11" y="11" width="9" height="9" fill="#ffb900" />
    </svg>
  )
}
