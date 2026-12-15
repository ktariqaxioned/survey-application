import type { User } from '@/payload-types'

export function homeForRole(role: User['role']): '/admin' | '/dashboard' {
  return role === 'admin' ? '/admin' : '/dashboard'
}
