// Map layout utilities and score-dependent visual variants.
export const quadrantColors = {
  engage: '[--quadrant:var(--color-fuchsia-200)]',
  activate: '[--quadrant:var(--color-indigo-200)]',
  monitor: '[--quadrant:var(--color-zinc-300)]',
  develop: '[--quadrant:var(--color-orange-200)]',
} as const

export const markerColors = {
  gain: 'rounded-full bg-foreground',
  skin: 'rounded-none bg-violet-500',
  both: 'rounded-sm bg-sky-800',
} as const

export const mapPanel = 'min-w-0 rounded-none border bg-card p-4 ring-0 sm:p-6'
