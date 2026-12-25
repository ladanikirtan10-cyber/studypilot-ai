import { cn } from '@/lib/cn'

export function LogoMark({ className }: { className?: string }) {
  return <img src={`${import.meta.env.BASE_URL}favicon.svg`} alt="" className={cn('size-8', className)} />
}

export function Logo({ compact, className }: { compact?: boolean; className?: string }) {
  return (
    <span className={cn('inline-flex items-center gap-2.5', className)}>
      <LogoMark />
      {!compact && (
        <span className="text-[1.0625rem] font-bold tracking-[-0.02em] whitespace-nowrap">
          StudyPilot <span className="text-teal-deep">AI</span>
        </span>
      )}
    </span>
  )
}
