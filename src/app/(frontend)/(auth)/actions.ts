'use server'

import config from '@payload-config'
import { login as payloadLogin, logout as payloadLogout } from '@payloadcms/next/auth'
import { getPayload } from 'payload'
import { redirect } from 'next/navigation'

import { homeForRole } from '@/lib/auth/homeForRole'
import { formatZodErrors, loginSchema, registerSchema } from '@/lib/validation/auth'

export type AuthActionState = {
  error?: string
  fieldErrors?: Record<string, string>
  success?: string
}

function formString(formData: FormData, key: string): string {
  const value = formData.get(key)
  return typeof value === 'string' ? value : ''
}

export async function loginAction(
  _prev: AuthActionState,
  formData: FormData,
): Promise<AuthActionState> {
  const parsed = loginSchema.safeParse({
    email: formString(formData, 'email').trim(),
    password: formString(formData, 'password'),
  })

  if (!parsed.success) {
    return { fieldErrors: formatZodErrors(parsed.error) }
  }

  try {
    const result = await payloadLogin({
      collection: 'users',
      config,
      email: parsed.data.email,
      password: parsed.data.password,
    })

    const role = result.user?.role === 'admin' ? 'admin' : 'user'
    redirect(homeForRole(role))
  } catch (error) {
    if (isNextRedirect(error)) throw error
    return { error: 'Check your email and password.' }
  }
}

export async function registerAction(
  _prev: AuthActionState,
  formData: FormData,
): Promise<AuthActionState> {
  const parsed = registerSchema.safeParse({
    name: formString(formData, 'name'),
    email: formString(formData, 'email').trim(),
    password: formString(formData, 'password'),
    confirmPassword: formString(formData, 'confirmPassword'),
  })

  if (!parsed.success) {
    return { fieldErrors: formatZodErrors(parsed.error) }
  }

  const payload = await getPayload({ config })

  try {
    // Role is always forced to 'user' server-side; ignore any client role.
    await payload.create({
      collection: 'users',
      data: {
        name: parsed.data.name,
        email: parsed.data.email,
        password: parsed.data.password,
        role: 'user',
      },
      overrideAccess: false,
    })
  } catch (error) {
    if (isDuplicateEmail(error)) {
      return { error: 'An account with this email already exists. Try logging in.' }
    }
    return { error: 'Could not create your account. Check your details and try again.' }
  }

  redirect('/login?registered=1')
}

export async function logoutAction(): Promise<void> {
  await payloadLogout({ config })
  redirect('/login')
}

function isNextRedirect(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'digest' in error &&
    typeof (error as { digest?: unknown }).digest === 'string' &&
    (error as { digest: string }).digest.startsWith('NEXT_REDIRECT')
  )
}

function isDuplicateEmail(error: unknown): boolean {
  const message =
    typeof error === 'object' && error !== null && 'message' in error
      ? String((error as { message: unknown }).message)
      : String(error)
  return /unique|already|duplicate|email/i.test(message)
}
