import type { ReactNode } from 'react'
import { cn } from '@/lib/cn'

export function Section({
  id,
  title,
  intro,
  children,
  className,
  align = 'left',
}: {
  id?: string
  title: string
  intro?: ReactNode
  children: ReactNode
  className?: string
  align?: 'left' | 'center'
}) {
  return (
    <section id={id} className={cn('px-5 py-16 sm:py-24', className)}>
      <div className="mx-auto max-w-[1120px]">
        <div className={cn('mb-10 max-w-2xl sm:mb-12', align === 'center' && 'mx-auto text-center')}>
          <h2 className="text-[clamp(1.75rem,3.4vw,2.6rem)] leading-[1.12] font-bold tracking-[-0.03em]">{title}</h2>
          {intro && <p className="mt-4 text-[1.0625rem] leading-relaxed text-slate-ink">{intro}</p>}
        </div>
        {children}
      </div>
    </section>
  )
}
