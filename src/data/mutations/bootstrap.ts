import { timingSafeEqual } from 'node:crypto'
import type { Payload } from 'payload'

/**
 * Shared bootstrap helpers used by the CLI script and integration tests.
 * The bootstrap secret must never be shipped to the frontend.
 */

export function hasValidBootstrapSecret(provided: string | undefined | null): boolean {
  const expected = process.env.BOOTSTRAP_SECRET?.trim()
  if (!expected || expected.length < 16) return false
  if (!provided) return false

  const a = Buffer.from(provided)
  const b = Buffer.from(expected)
  if (a.length !== b.length) return false
  return timingSafeEqual(a, b)
}

export async function adminExists(payload: Payload): Promise<boolean> {
  const { totalDocs } = await payload.count({
    collection: 'users',
    where: { role: { equals: 'admin' } },
  })
  return totalDocs > 0
}

export type BootstrapAdminInput = {
  email: string
  name: string
  password: string
  secret: string
}

/**
 * Creates the first administrator when none exist and the bootstrap secret is valid.
 * Throws if bootstrap is unavailable or input is invalid.
 */
export async function bootstrapFirstAdmin(
  payload: Payload,
  input: BootstrapAdminInput,
): Promise<{ id: number; email: string }> {
  if (!hasValidBootstrapSecret(input.secret)) {
    throw new Error('Invalid or missing bootstrap secret.')
  }

  if (await adminExists(payload)) {
    throw new Error('An administrator already exists. Bootstrap is disabled.')
  }

  const email = input.email.trim().toLowerCase()
  const name = input.name.trim()

  if (!email || !name || !input.password) {
    throw new Error('Name, email, and password are required.')
  }

  const {
    docs: [existing],
  } = await payload.find({
    collection: 'users',
    where: { email: { equals: email } },
    limit: 1,
  })

  if (existing) {
    throw new Error('A user with this email already exists.')
  }

  const admin = await payload.create({
    collection: 'users',
    data: {
      email,
      name,
      password: input.password,
      role: 'admin',
    },
    // Trusted server-only path: allow assigning admin when no req.user exists yet.
    context: { allowAdminRole: true },
  })

  return { id: admin.id, email: admin.email }
}
