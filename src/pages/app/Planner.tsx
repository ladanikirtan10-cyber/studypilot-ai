import { CalendarPlus, Check, ChevronLeft, ChevronRight, Layers, Pencil, WandSparkles } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router'
import { KINDS } from '@/components/planner/kinds'
import { PlanModal } from '@/components/planner/PlanModal'
import { ReviewModal } from '@/components/planner/ReviewModal'
import { StudyCalendar } from '@/components/planner/StudyCalendar'
import { TaskModal } from '@/components/planner/TaskModal'
import { Button, IconButton } from '@/components/ui/Button'
import { DashboardCard } from '@/components/ui/Card'
import { Segmented } from '@/components/ui/Field'
import { ProgressRing } from '@/components/ui/Progress'
import { EmptyState, ErrorState, LoadingSkeleton } from '@/components/ui/States'
import { useToast } from '@/context/ToastContext'
import { useCards, useSettings, useTaskActions, useTasks } from '@/hooks/queries'
import { cn } from '@/lib/cn'
import { addDays, addMonths, daysBetween, fmt, fmtShort, type ISODate, relativeDay, startOfWeek, today } from '@/lib/date'
import { formatMinutes, formatTime, plural } from '@/lib/format'
import type { StudyTask } from '@/types'

export default function Planner() {
  const [params, setParams] = useSearchParams()
  const { data: tasks, error, refetch } = useTasks()
  const { data: cards } = useCards()
  const { data: settings } = useSettings()
  const { update } = useTaskActions()
  const toast = useToast()
  const weekStart = settings?.appearance.weekStart ?? 1
  const [view, setView] = useState<'week' | 'month'>('week')
  const [day, setDay] = useState<ISODate>(today())
  const [editing, setEditing] = useState<StudyTask | null>(null)
  const [dialog, setDialog] = useState<'task' | 'plan' | 'review' | null>(null)

  // Links from search, notifications and quick actions open the right thing.
  useEffect(() => {
    const date = params.get('date')
    if (date && /^\d{4}-\d{2}-\d{2}$/.test(date)) setDay(date)
    if (params.has('review') && !cards) return
    if (params.has('new')) {
      setEditing(null)
      setDialog('task')
    } else if (params.has('plan')) setDialog('plan')
    else if (params.has('review')) setDialog('review')
    if ([...params].length) setParams({}, { replace: true })
  }, [params, setParams, cards])

  const due = useMemo(() => (cards ?? []).filter((c) => c.due <= today()), [cards])
  if (error) return <ErrorState error={error} onRetry={refetch} />
  const list = (tasks ?? []).filter((t) => t.date === day)
  const doable = list.filter((t) => t.kind !== 'deadline')
  const done = doable.filter((t) => t.done).length
  const deadlines = (tasks ?? []).filter((t) => t.kind === 'deadline' && !t.done && t.date >= today()).slice(0, 4)
  const step = (n: 1 | -1) => setDay(view === 'week' ? addDays(day, 7 * n) : addMonths(day, n))
  const from = startOfWeek(day, weekStart)
  const label = view === 'week' ? `${fmtShort(from)} to ${fmtShort(addDays(from, 6))}` : fmt(day, { month: 'long', year: 'numeric' })
  const move = (t: StudyTask, date: ISODate) =>
    update.mutate({ id: t.id, patch: { date } }, { onSuccess: () => toast.success(`Moved to ${fmt(date, { weekday: 'long', month: 'short', day: 'numeric' })}`, { label: 'Undo', onClick: () => update.mutate({ id: t.id, patch: { date: t.date } }) }) })
  const openTask = (t: StudyTask) => {
    setEditing(t)
    setDialog('task')
  }
  const upcoming = [1, 2, 3, 4, 5, 6, 7].map((n) => ({ d: addDays(today(), n), n: (cards ?? []).filter((c) => c.due === addDays(today(), n)).length }))
  const peak = Math.max(1, ...upcoming.map((u) => u.n))

  return (
    <div className="grid gap-5">
      <div className="flex flex-wrap items-center gap-2.5">
        <div className="flex items-center">
          <IconButton icon={ChevronLeft} label={`Previous ${view}`} onClick={() => step(-1)} />
          <Button variant="secondary" size="sm" onClick={() => setDay(today())}>
            Today
          </Button>
          <IconButton icon={ChevronRight} label={`Next ${view}`} onClick={() => step(1)} />
        </div>
        <h1 className="mr-auto text-lg font-semibold" aria-live="polite">
          {label}
        </h1>
        <Segmented label="Calendar view" value={view} onChange={setView} options={[{ value: 'week', label: 'Week' }, { value: 'month', label: 'Month' }]} />
        <Button variant="secondary" icon={WandSparkles} onClick={() => setDialog('plan')}>
          Create study plan
        </Button>
        <Button
          icon={CalendarPlus}
          onClick={() => {
            setEditing(null)
            setDialog('task')
          }}
        >
          Add task
        </Button>
      </div>
      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_21rem]">
        <section aria-label="Calendar" className="overflow-hidden rounded-xl border bg-white shadow-rest">
          {tasks ? <StudyCalendar view={view} anchor={day} weekStart={weekStart} tasks={tasks} selected={day} onSelect={setDay} onOpen={openTask} onMove={move} /> : <LoadingSkeleton className="h-96" />}
          <ul className="flex flex-wrap gap-x-5 gap-y-1 border-t px-4 py-2.5 text-xs text-slate-ink">
            {Object.values(KINDS).map((k) => (
              <li key={k.label} className="flex items-center gap-1.5">
                <span className={cn('size-2.5 rounded-xs', k.bar)} aria-hidden />
                {k.label}
              </li>
            ))}
          </ul>
        </section>
        <DashboardCard
          title={fmt(day, { weekday: 'long', month: 'long', day: 'numeric' })}
          description={doable.length ? `${done} of ${plural(doable.length, 'task')} done, ${formatMinutes(doable.reduce((n, t) => n + t.minutes, 0))}` : 'Nothing planned'}
          action={doable.length ? <ProgressRing value={(done / doable.length) * 100} size={48} stroke={5} label="Daily progress"><span className="text-xs">{Math.round((done / doable.length) * 100)}%</span></ProgressRing> : undefined}
        >
          {list.length ? (
            <ul className="-mx-1 grid gap-1">
              {list.map((t) => {
                const k = KINDS[t.kind]
                return (
                  <li key={t.id} className="group flex items-center gap-3 rounded-lg px-1 py-1.5 hover:bg-mint-soft">
                    <button type="button" role="checkbox" aria-checked={t.done} aria-label={`Mark ${t.title} as done`} onClick={() => update.mutate({ id: t.id, patch: { done: !t.done } })} className="grid size-9 shrink-0 place-items-center rounded-md">
                      <span className={cn('grid size-5.5 place-items-center rounded-full border-2', t.done ? 'border-teal-deep bg-teal-deep text-white' : 'border-[#b4c2bd]')}>{t.done && <Check className="size-3.5" strokeWidth={3} aria-hidden />}</span>
                    </button>
                    <span className="min-w-0 flex-1">
                      <span className={cn('block text-sm leading-snug font-semibold', t.done && 'text-slate-ink line-through')}>{t.title}</span>
                      <span className="flex flex-wrap items-center gap-x-1.5 text-[0.8125rem] text-slate-ink">
                        <k.icon className="size-3.5" aria-hidden />
                        {formatTime(t.time)}
                        {t.minutes > 0 && `, ${formatMinutes(t.minutes)}`}
                      </span>
                    </span>
                    <IconButton icon={Pencil} size="sm" label={`Edit ${t.title}`} onClick={() => openTask(t)} />
                  </li>
                )
              })}
            </ul>
          ) : (
            <EmptyState icon={CalendarPlus} title="Open day" body="Add a task, or drag one here from another day." className="py-6" action={<Button variant="secondary" size="sm" onClick={() => { setEditing(null); setDialog('task') }}>Add task</Button>} />
          )}
        </DashboardCard>
      </div>
      <div className="grid gap-5 lg:grid-cols-2">
        <DashboardCard title="Spaced repetition" description="Cards return just before you would forget them">
          <div className="flex flex-1 flex-col gap-5 sm:flex-row sm:items-center">
            <div className="flex-1">
              <p className="text-[2.4rem] leading-none font-bold tracking-[-0.035em]">{due.length}</p>
              <p className="mt-1 text-slate-ink">{due.length === 1 ? 'card due today' : 'cards due today'}</p>
              <Button className="mt-4" icon={Layers} disabled={!due.length} onClick={() => setDialog('review')}>
                {due.length ? 'Start review' : 'All caught up'}
              </Button>
            </div>
            <ol aria-label="Cards due over the next week" className="grid flex-1 grid-cols-7 items-end gap-1.5">
              {upcoming.map(({ d, n }) => (
                <li key={d} title={`${fmt(d, { weekday: 'long' })}: ${plural(n, 'card')}`} className="text-center text-xs text-slate-ink">
                  <span className="block font-semibold text-ink tabular-nums">{n}</span>
                  <span className="mx-auto mt-1 block w-5 rounded-t-[4px] bg-[#c98a2b]" style={{ height: `${4 + (n / peak) * 56}px`, opacity: n ? 1 : 0.25 }} />
                  <span className="mt-1 block">{fmt(d, { weekday: 'narrow' })}</span>
                </li>
              ))}
            </ol>
          </div>
        </DashboardCard>
        <DashboardCard title="Upcoming deadlines" description="Exams and due dates">
          {deadlines.length ? (
            <ul className="grid gap-1">
              {deadlines.map((t) => {
                const n = daysBetween(today(), t.date)
                return (
                  <li key={t.id}>
                    <button type="button" onClick={() => setDay(t.date)} className="-mx-2 flex w-[calc(100%+1rem)] items-center gap-4 rounded-lg px-2 py-2 text-left hover:bg-mint-soft">
                      <span className={cn('w-14 shrink-0 rounded-md py-1.5 text-center', n <= 7 ? 'bg-error-soft text-error-ink' : 'bg-gold-soft text-gold-ink')}>
                        <span className="block text-lg leading-none font-bold tabular-nums">{n}</span>
                        <span className="text-xs">{n === 1 ? 'day' : 'days'}</span>
                      </span>
                      <span className="min-w-0">
                        <span className="block truncate font-semibold">{t.title}</span>
                        <span className="block text-[0.8125rem] text-slate-ink">
                          {n < 7 ? relativeDay(t.date) : fmt(t.date, { weekday: 'long', month: 'long', day: 'numeric' })}, {formatTime(t.time)}
                        </span>
                      </span>
                    </button>
                  </li>
                )
              })}
            </ul>
          ) : (
            <EmptyState icon={CalendarPlus} title="No deadlines set" body="Add an exam date and the planner can work back from it." className="py-6" action={<Button variant="secondary" size="sm" onClick={() => setDialog('plan')}>Create study plan</Button>} />
          )}
        </DashboardCard>
      </div>
      <TaskModal open={dialog === 'task'} onClose={() => setDialog(null)} task={editing} date={day} />
      <PlanModal open={dialog === 'plan'} onClose={() => setDialog(null)} onAdded={setDay} />
      <ReviewModal open={dialog === 'review'} onClose={() => setDialog(null)} due={due} />
    </div>
  )
}
