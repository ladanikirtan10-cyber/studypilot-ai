import { useState } from 'react'
import { cn } from '@/lib/cn'
import { fmt, fromISO, type ISODate } from '@/lib/date'
import { formatMinutes } from '@/lib/format'

// One hue, light to dark.
const RAMP = ['#edf1ef', '#c4e9e0', '#86d0c3', '#3fa99b', '#1b655f']
const level = (m: number) => (m === 0 ? 0 : m < 30 ? 1 : m < 60 ? 2 : m < 90 ? 3 : 4)

export function StudyHeatmap({ days }: { days: { date: ISODate; minutes: number }[] }) {
  const [active, setActive] = useState<number | null>(null)
  const weeks = Math.ceil(days.length / 7)
  const shown = active === null ? null : days[active]
  return (
    <div>
      <div className="overflow-x-auto pb-1" tabIndex={0} role="region" aria-label="Study time by day">
        <div className="flex min-w-max gap-2">
          <div className="grid grid-rows-7 gap-1 pt-5 text-[0.6875rem] leading-4 text-slate-ink" aria-hidden>
            {days.slice(0, 7).map((d, i) => (
              <span key={d.date} className="h-4 sm:h-4.5">{i % 2 === 0 ? fmt(d.date, { weekday: 'short' }) : ''}</span>
            ))}
          </div>
          <div className="flex-1">
            <div className="mb-1 grid h-4 gap-1 text-[0.6875rem] text-slate-ink" style={{ gridTemplateColumns: `repeat(${weeks}, minmax(0.75rem, 1fr))` }} aria-hidden>
              {Array.from({ length: weeks }, (_, w) => {
                const d = days[w * 7]
                const first = w === 0 || fromISO(d.date).getMonth() !== fromISO(days[(w - 1) * 7].date).getMonth()
                return <span key={w} className="w-0 whitespace-nowrap">{first && (w === 0 || w < weeks - 1) ? fmt(d.date, { month: 'short' }) : ''}</span>
              })}
            </div>
            <div className="grid grid-flow-col grid-rows-7 gap-1" style={{ gridTemplateColumns: `repeat(${weeks}, minmax(0.75rem, 1fr))` }} onMouseLeave={() => setActive(null)}>
              {days.map((d, i) => (
                <span
                  key={d.date}
                  onMouseEnter={() => setActive(i)}
                  onClick={() => setActive(i)}
                  title={`${fmt(d.date, { weekday: 'short', month: 'short', day: 'numeric' })}: ${formatMinutes(d.minutes)}`}
                  className={cn('h-4 rounded-[4px] transition-transform sm:h-4.5', active === i && 'ring-2 ring-teal-deep')}
                  style={{ background: RAMP[level(d.minutes)] }}
                />
              ))}
            </div>
          </div>
        </div>
      </div>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-ink">
        <span>{shown ? `${fmt(shown.date, { weekday: 'long', month: 'long', day: 'numeric' })}: ${shown.minutes ? formatMinutes(shown.minutes) : 'no study time'}` : 'Hover over or tap a day for details.'}</span>
        <span className="flex items-center gap-1.5">
          None
          {RAMP.map((c) => (
            <span key={c} aria-hidden className="size-3.5 rounded-[4px]" style={{ background: c }} />
          ))}
          90+ min
        </span>
      </div>
    </div>
  )
}
