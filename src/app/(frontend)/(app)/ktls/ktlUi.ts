import { cva } from 'class-variance-authority'

export const hubButton = cva(
  'h-10 rounded-none border px-5 text-xs font-bold tracking-[0.14em] uppercase shadow-none',
  {
    variants: {
      tone: {
        solid:
          'border-[#181b21] bg-[#181b21] text-white hover:border-[#e0e8f8] hover:bg-[#e0e8f8] hover:text-[#181b21]',
        outline:
          'border-[#646464] bg-white text-[#181b21] hover:border-[#e0e8f8] hover:bg-[#e0e8f8] hover:text-[#181b21]',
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
        outline: 'border-[#737477] bg-white text-[#181b21]',
        solid: 'border-[#181b21] bg-[#181b21] text-white',
        activate: 'border-[#becdf0] bg-[#becdf0] text-[#181b21]',
        engage: 'border-[#ffc3ff] bg-[#ffc3ff] text-[#181b21]',
        develop: 'border-[#f2bdab] bg-[#f2bdab] text-[#181b21]',
        monitor: 'border-[#d6d6d6] bg-[#f8f8f8] text-[#181b21]',
      },
    },
    defaultVariants: { tone: 'outline' },
  },
)

export const hubField =
  'h-10 w-full rounded-none border border-[#737477] bg-[#f8f8f8] px-2.5 text-sm text-[#353539] shadow-none hover:bg-white disabled:border-[#d6d6d6] disabled:text-[#646464] disabled:opacity-100'

export const hubSelectTrigger =
  'h-10 w-full rounded-none border border-[#737477] bg-[#f8f8f8] px-2.5 text-sm text-[#353539] shadow-none hover:bg-white data-[size=default]:h-10 data-[size=sm]:h-10 disabled:border-[#d6d6d6] disabled:text-[#646464] disabled:opacity-100'

export const hubKicker =
  'text-xs font-bold tracking-[0.14em] text-[#646464] uppercase'

export const hubCrumb =
  'mb-1.5 text-[13px] text-[#646464] [&_a]:text-[#646464] [&_a]:no-underline [&_a]:underline-offset-2 hover:[&_a]:underline'
