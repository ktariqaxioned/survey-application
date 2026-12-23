import { cva } from 'class-variance-authority'

export const hubButton = cva(
  'h-10 rounded-none border px-5 text-xs font-bold tracking-[0.14em] uppercase shadow-none',
  {
    variants: {
      tone: {
        solid:
          'border-primary bg-primary text-primary-foreground hover:border-accent hover:bg-accent hover:text-foreground',
        outline:
          'border-input bg-card text-foreground hover:border-accent hover:bg-accent hover:text-foreground',
      },
    },
    defaultVariants: { tone: 'solid' },
  },
)

export const hubChip = cva(
  'inline-flex h-auto items-center gap-1.5 rounded-none border px-2 py-0.5 text-xs font-normal whitespace-nowrap',
  {
    variants: {
      tone: {
        outline: 'border-input bg-card text-foreground',
        solid: 'border-primary bg-primary text-primary-foreground',
        activate: 'border-indigo-200 bg-indigo-200 text-foreground',
        engage: 'border-fuchsia-200 bg-fuchsia-200 text-foreground',
        develop: 'border-orange-200 bg-orange-200 text-foreground',
        monitor: 'border-border bg-background text-foreground',
      },
    },
    defaultVariants: { tone: 'outline' },
  },
)

export const hubField =
  'h-10 w-full rounded-none border border-input bg-background px-2.5 text-sm text-foreground shadow-none hover:bg-card disabled:border-border disabled:text-muted-foreground disabled:opacity-100'

export const hubSelectTrigger =
  'h-10 w-full rounded-none border border-input bg-background px-2.5 text-sm text-foreground shadow-none hover:bg-card data-[size=default]:h-10 data-[size=sm]:h-10 disabled:border-border disabled:text-muted-foreground disabled:opacity-100'

export const hubKicker = 'text-xs font-bold tracking-[0.14em] text-muted-foreground uppercase'

export const hubCrumb =
  'mb-1.5 text-[13px] text-muted-foreground [&_a]:text-muted-foreground [&_a]:no-underline [&_a]:underline-offset-2 hover:[&_a]:underline'
