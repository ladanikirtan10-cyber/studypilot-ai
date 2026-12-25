import { AlertTriangle, type LucideIcon, RotateCw } from 'lucide-react'
import type { ReactNode } from 'react'
import { cn } from '@/lib/cn'
import { Button } from './Button'

export function LoadingSkeleton({ className }: { className?: string }) {
  return (
    <div
      aria-hidden
      className={cn(
        'animate-shimmer rounded-md bg-[linear-gradient(100deg,#edf1ef_30%,#f8faf9_50%,#edf1ef_70%)] bg-[length:200%_100%]',
        className,
      )}
    />
  )
}

export function PageSkeleton() {
  return (
    <div role="status" aria-label="Loading" className="grid gap-5">
      <LoadingSkeleton className="h-36 rounded-xl" />
      <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <LoadingSkeleton key={i} className="h-32 rounded-xl" />
        ))}
      </div>
      <LoadingSkeleton className="h-72 rounded-xl" />
    </div>
  )
}

export function EmptyState({ icon: Icon, title, body, action, className }: { icon: LucideIcon; title: string; body: ReactNode; action?: ReactNode; className?: string }) {
  return (
    <div className={cn('flex flex-col items-center justify-center px-6 py-12 text-center', className)}>
      <span className="mb-4 grid size-12 place-items-center rounded-lg bg-mint text-teal-ink">
        <Icon className="size-5.5" aria-hidden />
      </span>
      <h3 className="text-base font-semibold">{title}</h3>
      <p className="mt-1 max-w-sm text-sm text-slate-ink">{body}</p>
      {action && <div className="mt-5 flex flex-wrap justify-center gap-2">{action}</div>}
    </div>
  )
}

export function ErrorState({ error, onRetry }: { error: unknown; onRetry?: () => void }) {
  return (
    <div role="alert" className="flex flex-col items-center px-6 py-12 text-center">
      <span className="mb-4 grid size-12 place-items-center rounded-lg bg-error-soft text-error-ink">
        <AlertTriangle className="size-5.5" aria-hidden />
      </span>
      <h3 className="text-base font-semibold">This didn’t load</h3>
      <p className="mt-1 max-w-sm text-sm text-slate-ink">{error instanceof Error ? error.message : 'The server did not respond.'}</p>
      {onRetry && (
        <Button className="mt-5" variant="secondary" icon={RotateCw} onClick={onRetry}>
          Try again
        </Button>
      )}
    </div>
  )
}
