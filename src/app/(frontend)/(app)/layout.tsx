import type { ReactNode } from 'react'

import { KTLWorkspace } from '@/components/KTLWorkspace'
import { requireAuth } from '@/lib/auth/requireAuth'

const roleLabels = {
  country: 'Market lead',
  regional: 'Regional lead',
  global: 'Global lead',
  admin: 'Admin',
  user: 'User',
} as const

export default async function AppLayout({ children }: { children: ReactNode }) {
  const user = await requireAuth()

  return (
    <KTLWorkspace
      role={user.role}
      roleLabel={roleLabels[user.role]}
      scope="All markets"
      name={user.name}
      email={user.email}
    >
      {children}
    </KTLWorkspace>
  )
}
