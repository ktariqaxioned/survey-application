import type { User } from '@/payload-types'

export function homeForRole(role: User['role']): '/ktls' | '/dashboard' {
  return role === 'admin' || role === 'country' || role === 'regional' || role === 'global'
    ? '/ktls'
    : '/dashboard'
}
