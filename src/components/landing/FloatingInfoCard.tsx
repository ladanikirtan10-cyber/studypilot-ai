import type { LucideIcon } from 'lucide-react'
import type { CSSProperties, ReactNode } from 'react'
import { cn } from '@/lib/cn'

interface FloatingInfoCardProps {
  title: string
  icon: LucideIcon
  href: string
  children: ReactNode
  className?: string
  style?: CSSProperties
  /** Resting tilt in degrees: [x, y, z]. Straightens on hover and focus. */
  tilt?: [number, number, number]
  delay?: number
  stacked?: boolean
}

/** Translucent card that hangs in the hero's 3D space and links to its section. */
export function FloatingInfoCard({ title, icon: Icon, href, children, className, style, tilt = [0, 0, 0], delay = 0, stacked }: FloatingInfoCardProps) {
  return (
    <div className={cn('group [perspective:900px]', className)} style={style}>
      <div className="lg:animate-drift" style={{ animationDelay: `${-delay}s` }}>
        <a
          href={href}
          style={{ '--tilt': `rotateX(${tilt[0]}deg) rotateY(${tilt[1]}deg) rotate(${tilt[2]}deg)` } as CSSProperties}
          className="relative block transition-transform duration-500 ease-out lg:[transform:var(--tilt)] lg:group-hover:[transform:none] lg:focus-visible:[transform:none]"
        >
          {stacked && (
            <>
              <span className="absolute inset-0 translate-x-3 translate-y-1.5 rotate-6 rounded-lg border bg-white/80 shadow-rest" />
              <span className="absolute inset-0 translate-x-1.5 translate-y-1 rotate-3 rounded-lg border bg-white/90 shadow-rest" />
            </>
          )}
          <span className="glass relative block rounded-lg p-3.5 shadow-float">
            <span className="mb-2 flex items-center gap-2 text-[0.8125rem] font-semibold">
              <span className="grid size-6 shrink-0 place-items-center rounded-sm bg-mint text-teal-ink">
                <Icon className="size-3.5" aria-hidden />
              </span>
              {title}
            </span>
            {children}
          </span>
        </a>
      </div>
    </div>
  )
}
