import type { HTMLAttributes, ReactNode } from 'react'
import { cn } from '@/lib/cn'

export function Card({ className, ...rest }: HTMLAttributes<HTMLElement>) {
  return <section className={cn('rounded-xl border bg-white p-5 shadow-rest sm:p-6', className)} {...rest} />
}

/** Titled surface used by every panel in the workspace. */
export function DashboardCard({
  title,
  description,
  action,
  children,
  className,
}: {
  title: string
  description?: ReactNode
  action?: ReactNode
  children: ReactNode
  className?: string
}) {
  return (
    <Card className={cn('flex min-w-0 flex-col', className)} aria-label={title}>
      <header className="mb-4 flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-[1.0625rem] leading-snug font-semibold">{title}</h2>
          {description && <p className="mt-0.5 text-[0.8125rem] text-slate-ink">{description}</p>}
        </div>
        {action && <div className="shrink-0">{action}</div>}
      </header>
      {children}
    </Card>
  )
}
