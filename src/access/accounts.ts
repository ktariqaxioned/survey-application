import type { Access, PayloadRequest } from 'payload'

export const isAdmin = ({ req }: { req: PayloadRequest }): boolean => req.user?.role === 'admin'

export const isUser = ({ req }: { req: PayloadRequest }): boolean => req.user?.role === 'user'

export const isAuthenticated = ({ req }: { req: PayloadRequest }): boolean =>
  isAdmin({ req }) || isUser({ req })

export const adminOrSelf: Access = ({ req }) => {
  if (isAdmin({ req })) return true
  if (req.user?.role !== 'user') return false

  return { id: { equals: req.user.id } }
}

export const adminOrOwner: Access = ({ req }) => {
  if (isAdmin({ req })) return true
  if (req.user?.role !== 'user') return false

  return { owner: { equals: req.user.id } }
}
