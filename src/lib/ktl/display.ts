import type { Where } from 'payload'
import type { Ktl, KtlAction, KtlArchetype } from '@/payload-types'

export const strategicActions = {
  engage: 'Build a relevant scientific or educational relationship.',
  activate: 'Confirm level and readiness, then activate against matched needs.',
  monitor: 'Reassess periodically without major investment.',
  develop: 'Invest against a defined future capability or visibility need.',
} satisfies Record<KtlAction['key'], string>

export const actionKeys = Object.keys(strategicActions) as KtlAction['key'][]

export const suggestedRoles = {
  trainer: { label: 'Trainer', description: 'Teaches other injectors or doctors' },
  research: { label: 'Research partner', description: 'Does research and publishes' },
  digital: { label: 'Digital contributor', description: 'Creates and leads online content' },
  strategy: { label: 'Strategy adviser', description: 'Advises on science and future direction' },
  marketing: { label: 'Marketing partner', description: 'Supports launches and campaigns' },
  business: { label: 'Business adviser', description: 'Helps clinics grow' },
} satisfies Record<KtlArchetype['key'], { label: string; description: string }>

export const roleKeys = Object.keys(suggestedRoles) as KtlArchetype['key'][]

export const tierNames = {
  lt: 'Local trainer',
  lmt: 'Local mentor trainer',
  ascent: 'Accelerated development',
  apex: 'Faculty leader',
  edge: 'Strategic advisory group',
} as const

export function tierLabel(tier: string, domain: string) {
  if (domain === 'skin' && tier === 'lt') return 'LE'
  if (domain === 'skin' && tier === 'lmt') return 'LME'
  return tier.toUpperCase()
}

export function labelForKey(key: string) {
  return key.charAt(0).toUpperCase() + key.slice(1)
}

export function marketScope(role: string) {
  if (role === 'country') return 'Assigned markets'
  if (role === 'regional') return 'Regional markets'
  return 'All markets'
}

export function profileHref(record: Pick<Ktl, 'id' | 'profileStatus'>) {
  return record.profileStatus === 'submitted' || record.profileStatus === 'needs-update'
    ? `/ktls/${record.id}`
    : `/ktls/${record.id}/profile`
}

const dateFormat = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  timeZone: 'UTC',
})

export function formatProfileDate(value: string) {
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? '—' : dateFormat.format(date)
}

export function annualReviewCutoff() {
  const today = new Date()
  const cutoff = new Date(
    Date.UTC(today.getUTCFullYear() - 1, today.getUTCMonth(), today.getUTCDate(), 23, 59, 59, 999),
  )
  if (cutoff.getUTCMonth() !== today.getUTCMonth()) cutoff.setUTCDate(0)
  return cutoff.toISOString()
}

export const reviewDueWhere = (cutoff: string): Where => ({
  and: [
    { profileStatus: { in: ['submitted', 'needs-update'] } },
    { dateOfProfiling: { less_than_equal: cutoff } },
  ],
})

export function isReviewDue(
  record: Pick<Ktl, 'profileStatus' | 'dateOfProfiling'>,
  cutoff: string,
) {
  return (
    (record.profileStatus === 'submitted' || record.profileStatus === 'needs-update') &&
    Date.parse(record.dateOfProfiling) <= Date.parse(cutoff)
  )
}

function objectValue(value: unknown) {
  return value && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : undefined
}

export function profileResults(value: Ktl['currentResult']) {
  const result = objectValue(value)
  const scoredRoles = objectValue(result?.archetypes)
  return {
    action: actionKeys.find((key) => key === result?.action),
    roles: roleKeys.filter((key) => objectValue(scoredRoles?.[key])?.qualifies === true),
  }
}
