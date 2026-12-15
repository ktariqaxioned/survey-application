import type { User } from '@/payload-types'

export function homeForRole(role: User['role']): '/manage' | '/dashboard' {
  return role === 'admin' ? '/manage' : '/dashboard'
}
