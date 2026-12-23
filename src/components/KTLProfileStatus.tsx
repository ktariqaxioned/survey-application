import { cn } from '@/lib/utils'
import type { Ktl } from '@/payload-types'

const icons = {
  submitted: <path d="m3 8 3 3 7-7" />,
  draft: <path d="m10.5 2.5 3 3-8 8h-3v-3z" />,
  review: (
    <>
      <path d="M8 2 15 14H1L8 2Z" />
      <path d="M8 6v3m0 2v1" />
    </>
  ),
  update: (
    <>
      <circle cx="8" cy="8" r="6" />
      <path d="M8 7v4m0-6v1" />
    </>
  ),
  editing: (
    <>
      <circle cx="8" cy="8" r="6" />
      <path d="M8 5v3.5l2 1.2" />
    </>
  ),
  'not-started': <path d="M4 8h8" />,
}

const labels = {
  submitted: 'Submitted',
  draft: 'Draft',
  review: 'Review due',
  update: 'Needs update',
  editing: 'Being edited',
  'not-started': 'Not started',
}

export function KTLProfileStatus({
  status,
  reviewDue,
  label,
  editing,
}: {
  status: Ktl['profileStatus']
  reviewDue?: boolean
  label?: string
  editing?: boolean
}) {
  const key = reviewDue
    ? 'review'
    : editing
      ? 'editing'
      : status === 'needs-update'
        ? 'update'
        : status
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 whitespace-nowrap text-xs sm:text-sm [&>svg]:size-3.5 [&>svg]:shrink-0',
        key === 'review' && 'text-amber-800',
        key === 'draft' && 'text-indigo-700',
      )}
    >
      <svg
        aria-hidden="true"
        viewBox="0 0 16 16"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.3"
        strokeLinejoin="round"
      >
        {icons[key]}
      </svg>
      {label ?? labels[key]}
    </span>
  )
}
