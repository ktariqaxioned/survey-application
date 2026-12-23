import Link from 'next/link'

export function WorkspaceBrand({ href = '/' }: { href?: string }) {
  return (
    <Link href={href} className="grid justify-items-center gap-1 text-center text-foreground">
      <span className="font-serif text-lg leading-tight sm:text-2xl">KTL Excellence Hub</span>
      <span className="flex items-center justify-center gap-2 text-[10px] tracking-widest uppercase">
        Powered by{' '}
        <strong className="font-serif text-xs font-normal tracking-[0.2em]">Galderma</strong>
      </span>
    </Link>
  )
}
