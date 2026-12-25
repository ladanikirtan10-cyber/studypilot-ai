import { motion } from 'framer-motion'
import { cn } from '@/lib/cn'

export function ProgressBar({
  value,
  label,
  tone = 'teal',
  className,
}: {
  value: number
  label: string
  tone?: 'teal' | 'gold' | 'error'
  className?: string
}) {
  const v = Math.round(Math.min(100, Math.max(0, value)))
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuenow={v}
      aria-valuemin={0}
      aria-valuemax={100}
      className={cn('h-2 overflow-hidden rounded-full bg-line', className)}
    >
      <motion.div
        className={cn(
          'h-full rounded-full',
          tone === 'teal' && 'bg-gradient-to-r from-teal-deep to-teal',
          tone === 'gold' && 'bg-gradient-to-r from-[#c98a2b] to-gold',
          tone === 'error' && 'bg-error',
        )}
        initial={{ width: 0 }}
        animate={{ width: `${v}%` }}
        transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
      />
    </div>
  )
}

export function ProgressRing({
  value,
  size = 56,
  stroke = 6,
  label,
  children,
}: {
  value: number
  size?: number
  stroke?: number
  label: string
  children?: React.ReactNode
}) {
  const r = (size - stroke) / 2
  const c = 2 * Math.PI * r
  return (
    <div className="relative grid shrink-0 place-items-center" style={{ width: size, height: size }} role="img" aria-label={`${label}: ${Math.round(value)}%`}>
      <svg width={size} height={size} className="-rotate-90" aria-hidden>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--color-line)" strokeWidth={stroke} />
        <motion.circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="var(--color-series-1)"
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={c}
          initial={{ strokeDashoffset: c }}
          animate={{ strokeDashoffset: c * (1 - value / 100) }}
          transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
        />
      </svg>
      <div className="absolute inset-0 grid place-items-center text-sm font-semibold">{children}</div>
    </div>
  )
}
