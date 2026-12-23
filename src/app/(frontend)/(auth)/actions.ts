'use server'

import {
  loginAction as loginActionImpl,
  registerAction as registerActionImpl,
  logoutAction as logoutActionImpl,
} from '@/data/mutations/auth'

export type { AuthActionState } from '@/data/mutations/auth'

export async function loginAction(...args: Parameters<typeof loginActionImpl>) {
  return loginActionImpl(...args)
}

export async function registerAction(...args: Parameters<typeof registerActionImpl>) {
  return registerActionImpl(...args)
}

export async function logoutAction(...args: Parameters<typeof logoutActionImpl>) {
  return logoutActionImpl(...args)
}
