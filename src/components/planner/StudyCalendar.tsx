import { Check } from 'lucide-react'
import { useState } from 'react'
import { useMediaQuery } from '@/hooks/useMedia'
import { cn } from '@/lib/cn'
import { fmt, fromISO, type ISODate, monthGrid, startOfWeek, today, weekDays } from '@/lib/date'
import { formatMinutes, formatTime, plural, softHyphens } from '@/lib/format'
import type { StudyTask } from '@/types'
import { KINDS } from './kinds'

interface Props {
  view: 'week' | 'month'
  anchor: ISODate
  weekStart: 0 | 1
  tasks: StudyTask[]
  selected: ISODate
  onSelect: (d: ISODate) => void
  onOpen: (t: StudyTask) => void
  onMove: (t: StudyTask, date: ISODate) => void
}

/** Week and month grids. Tasks can be dragged to another day, or edited to change the date. */
export function StudyCalendar({ view, anchor, weekStart, tasks, selected, onSelect, onOpen, onMove }: Props) {
  const roomy = useMediaQuery('(min-width: 900px)')
  const [over, setOver] = useState<ISODate | null>(null)
  const days = view === 'week' ? weekDays(startOfWeek(anchor, weekStart)) : monthGrid(anchor, weekStart)
  const on = (d: ISODate) => tasks.filter((t) => t.date === d)
  const drop = (d: ISODate) => ({
    onDragOver: (e: React.DragEvent) => {
      if (!e.dataTransfer.types.includes('text/task')) return
      e.preventDefault()
      setOver(d)
    },
    onDragLeave: () => setOver(null),
    onDrop: (e: React.DragEvent) => {
      e.preventDefault()
      setOver(null)
      const t = tasks.find((x) => x.id === e.dataTransfer.getData('text/task'))
      if (t && t.date !== d) onMove(t, d)
    },
  })
  const drag = (t: StudyTask) => ({
    draggable: true,
    onDragStart: (e: React.DragEvent) => {
      e.dataTransfer.setData('text/task', t.id)
      e.dataTransfer.effectAllowed = 'move'
    },
  })
  const head = weekDays(days[0])

  // Narrow screens get a compact strip or grid; the day panel lists the tasks.
  if (!roomy)
    return (
      <div className="grid grid-cols-7 gap-1 p-2.5">
        {head.map((d) => (
          <span key={d} className="pb-1 text-center text-xs font-medium text-slate-ink">
            {fmt(d, { weekday: 'narrow' })}
          </span>
        ))}
        {days.map((d) => {
          const list = on(d)
          const out = view === 'month' && fromISO(d).getMonth() !== fromISO(anchor).getMonth()
          return (
            <button key={d} type="button" aria-pressed={d === selected} aria-label={`${fmt(d, { weekday: 'long', month: 'long', day: 'numeric' })}, ${plural(list.length, 'task')}`} onClick={() => onSelect(d)} className={cn('flex min-w-0 flex-col items-center gap-1 rounded-md py-1.5', d === selected ? 'bg-teal-deep text-white' : d === today() ? 'bg-mint' : '', out && d !== selected && 'text-slate-ink')}>
              <span className="text-sm font-semibold tabular-nums">{fromISO(d).getDate()}</span>
              <span className="flex h-1.5 gap-0.5">
                {list.slice(0, 3).map((t) => (
                  <i key={t.id} className={cn('size-1.5 rounded-full', d === selected ? 'bg-white' : KINDS[t.kind].bar)} />
                ))}
              </span>
            </button>
          )
        })}
      </div>
    )

  if (view === 'week')
    return (
      <div className="grid min-h-[26rem] grid-cols-7 divide-x">
        {days.map((d) => {
          const list = on(d)
          const minutes = list.reduce((n, t) => n + t.minutes, 0)
          return (
            <div key={d} {...drop(d)} className={cn('flex min-w-0 flex-col transition-colors', over === d ? 'bg-mint' : d === selected && 'bg-mint-soft/70')}>
              <button type="button" aria-pressed={d === selected} onClick={() => onSelect(d)} className="flex items-center gap-2 border-b px-2.5 py-2.5 text-left hover:bg-mint-soft">
                <span className={cn('grid size-8 shrink-0 place-items-center rounded-full font-bold tabular-nums', d === today() && 'bg-teal-deep text-white')}>{fromISO(d).getDate()}</span>
                <span className="min-w-0 text-xs leading-tight">
                  <span className="block font-semibold">{fmt(d, { weekday: 'short' })}</span>
                  <span className="block text-slate-ink">{minutes ? formatMinutes(minutes) : 'Free'}</span>
                </span>
              </button>
              <div className="grid content-start gap-1.5 p-1.5">
                {list.map((t) => {
                  const k = KINDS[t.kind]
                  return (
                    <button key={t.id} type="button" lang="en" {...drag(t)} onClick={() => onOpen(t)} title={`${t.title}. Drag to another day to reschedule.`} className={cn('relative cursor-grab overflow-hidden rounded-md py-2 pr-1.5 pl-2.5 text-left transition-shadow hover:shadow-lift active:cursor-grabbing', t.done ? 'bg-[#f1f5f3] text-slate-ink' : k.chip)}>
                      <span className={cn('absolute inset-y-0 left-0 w-1', k.bar)} />
                      <span className="block text-[0.6875rem] font-medium">{formatTime(t.time)}</span>
                      <span className={cn('line-clamp-3 text-xs leading-snug font-semibold hyphens-auto break-words', t.done && 'line-through')}>{softHyphens(t.title)}</span>
                      {t.done && <Check className="absolute top-2 right-1.5 size-3.5" aria-label="Done" />}
                    </button>
                  )
                })}
              </div>
            </div>
          )
        })}
      </div>
    )

  return (
    <div>
      <div className="grid grid-cols-7 border-b">
        {head.map((d) => (
          <span key={d} className="px-2.5 py-2 text-xs font-semibold text-slate-ink">
            {fmt(d, { weekday: 'short' })}
          </span>
        ))}
      </div>
      <div className="grid grid-cols-7">
        {days.map((d, i) => {
          const list = on(d)
          const out = fromISO(d).getMonth() !== fromISO(anchor).getMonth()
          return (
            <div key={d} {...drop(d)} className={cn('min-h-26 min-w-0 border-r border-b p-1.5 transition-colors', i % 7 === 6 && 'border-r-0', i > 34 && 'border-b-0', over === d ? 'bg-mint' : d === selected ? 'bg-mint-soft' : out && 'bg-ivory')}>
              <button type="button" aria-pressed={d === selected} aria-label={fmt(d, { weekday: 'long', month: 'long', day: 'numeric' })} onClick={() => onSelect(d)} className={cn('grid size-7 place-items-center rounded-full text-[0.8125rem] font-semibold tabular-nums hover:bg-mint', d === today() && 'bg-teal-deep text-white hover:bg-teal-ink', out && d !== today() && 'text-slate-ink')}>
                {fromISO(d).getDate()}
              </button>
              <div className="mt-1 grid gap-1">
                {list.slice(0, 2).map((t) => (
                  <button key={t.id} type="button" {...drag(t)} onClick={() => onOpen(t)} title={t.title} className={cn('truncate rounded-xs px-1.5 py-0.5 text-left text-[0.6875rem] font-semibold', t.done ? 'bg-[#f1f5f3] text-slate-ink line-through' : KINDS[t.kind].chip)}>
                    {t.title}
                  </button>
                ))}
                {list.length > 2 && (
                  <button type="button" onClick={() => onSelect(d)} className="px-1.5 text-left text-[0.6875rem] font-semibold text-slate-ink hover:underline">
                    {list.length - 2} more
                  </button>
                )}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
