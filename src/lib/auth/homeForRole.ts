import type { User } from '@/payload-types'

/** Temporary: all roles land in the KTL hub. */
export function homeForRole(_role: User['role']): '/overview' {
  return '/overview'
}
