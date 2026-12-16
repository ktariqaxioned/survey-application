import type { CollectionAfterChangeHook, CollectionAfterDeleteHook } from 'payload'

export const auditChange =
  (type: string): CollectionAfterChangeHook =>
  async ({ doc, previousDoc, operation, req }) => {
    if (req.context?.skipKTLAudit) return doc
    const safe = (value: Record<string, unknown> | undefined) => {
      if (!value || type !== 'user') return value
      return Object.fromEntries(
        ['id', 'name', 'email', 'role', 'markets', 'regions', 'active', 'lastSignInAt']
          .filter((key) => key in value)
          .map((key) => [key, value[key]]),
      )
    }
    await req.payload.create({
      collection: 'ktl-audit-events',
      data: {
        type,
        operation,
        recordId: String(doc.id),
        ktl: type === 'ktl' ? doc.id : doc.ktl ?? undefined,
        actor: req.user?.id ?? undefined,
        before: operation === 'update' ? safe(previousDoc) : undefined,
        after: safe(doc),
        occurredAt: new Date().toISOString(),
      },
      req,
      context: { skipKTLAudit: true },
      overrideAccess: true,
    })
    return doc
  }

export const auditDelete =
  (type: string): CollectionAfterDeleteHook =>
  async ({ doc, req }) => {
    await req.payload.create({
      collection: 'ktl-audit-events',
      data: {
        type,
        operation: 'delete',
        recordId: String(doc.id),
        ktl: type === 'ktl' ? doc.id : doc.ktl ?? undefined,
        actor: req.user?.id ?? undefined,
        before: doc,
        occurredAt: new Date().toISOString(),
      },
      req,
      overrideAccess: true,
    })
    return doc
  }
