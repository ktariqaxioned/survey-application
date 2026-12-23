/**
 * One-time first-admin bootstrap.
 *
 * Requires BOOTSTRAP_SECRET (min 16 chars) in the environment.
 * Refuses to run if any administrator already exists.
 * Never expose BOOTSTRAP_SECRET to frontend code or commit it to git.
 *
 * Usage:
 *   BOOTSTRAP_SECRET=... BOOTSTRAP_ADMIN_EMAIL=... BOOTSTRAP_ADMIN_NAME=... \
 *   BOOTSTRAP_ADMIN_PASSWORD=... pnpm bootstrap:admin
 */
import 'dotenv/config'
import { getPayload } from 'payload'

import { bootstrapFirstAdmin } from '../src/data/mutations/bootstrap.js'
import config from '../src/payload.config.js'

const secret = process.env.BOOTSTRAP_SECRET?.trim()
const email = process.env.BOOTSTRAP_ADMIN_EMAIL?.trim().toLowerCase()
const name = process.env.BOOTSTRAP_ADMIN_NAME?.trim()
const password = process.env.BOOTSTRAP_ADMIN_PASSWORD

if (!secret) throw new Error('Set BOOTSTRAP_SECRET to authorize first-admin bootstrap.')
if (!email) throw new Error('Set BOOTSTRAP_ADMIN_EMAIL to the admin account email.')
if (!name) throw new Error('Set BOOTSTRAP_ADMIN_NAME for the new administrator.')
if (!password) throw new Error('Set BOOTSTRAP_ADMIN_PASSWORD for the new administrator.')

const payload = await getPayload({ config })

try {
  const admin = await bootstrapFirstAdmin(payload, { email, name, password, secret })
  payload.logger.info(`First administrator created (${admin.email}). Bootstrap is now disabled.`)
} finally {
  await payload.destroy()
}
