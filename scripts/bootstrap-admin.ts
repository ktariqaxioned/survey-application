import { getPayload } from 'payload'

import config from '../src/payload.config.js'

const email = process.env.BOOTSTRAP_ADMIN_EMAIL?.trim().toLowerCase()
if (!email) throw new Error('Set BOOTSTRAP_ADMIN_EMAIL to the admin account email.')

const payload = await getPayload({ config })
try {
  const {
    docs: [account],
  } = await payload.find({
    collection: 'users',
    where: { email: { equals: email } },
    limit: 1,
  })

  if (account) {
    await payload.update({ collection: 'users', id: account.id, data: { role: 'admin' } })
  } else {
    const name = process.env.BOOTSTRAP_ADMIN_NAME?.trim()
    const password = process.env.BOOTSTRAP_ADMIN_PASSWORD

    if (!name || !password) {
      throw new Error('Set BOOTSTRAP_ADMIN_NAME and BOOTSTRAP_ADMIN_PASSWORD for a new account.')
    }

    await payload.create({ collection: 'users', data: { email, name, password, role: 'admin' } })
  }

  payload.logger.info('The admin account is ready.')
} finally {
  await payload.destroy()
}
