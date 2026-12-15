'use server'

import config from '@payload-config'
import { getPayload } from 'payload'
import { redirect } from 'next/navigation'

import { requireAdmin } from '@/lib/auth/requireAdmin'
import { createAdminSchema, formatZodErrors } from '@/lib/validation/auth'

export type CreateAdminState = {
  error?: string
  fieldErrors?: Record<string, string>
  success?: string
}

function formString(formData: FormData, key: string): string {
  const value = formData.get(key)
  return typeof value === 'string' ? value : ''
}

export async function createAdminAction(
  _prev: CreateAdminState,
  formData: FormData,
): Promise<CreateAdminState> {
  const admin = await requireAdmin()

  const parsed = createAdminSchema.safeParse({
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
    // Caller verified as admin above. Role is assigned only in this trusted server path.
    await payload.create({
      collection: 'users',
      data: {
        name: parsed.data.name,
        email: parsed.data.email,
        password: parsed.data.password,
        role: 'admin',
      },
      user: admin,
      overrideAccess: true,
      context: { allowAdminRole: true },
    })
  } catch (error) {
    if (isNextRedirect(error)) throw error
    if (isDuplicateEmail(error)) {
      return { error: 'An account with this email already exists.' }
    }
    return { error: 'Could not create the administrator. Try again.' }
  }

  redirect('/manage/admins?created=1')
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
