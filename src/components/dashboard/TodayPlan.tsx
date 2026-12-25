import { CalendarPlus, Check } from 'lucide-react'
import { ButtonLink } from '@/components/ui/Button'
import { DashboardCard } from '@/components/ui/Card'
import { ProgressRing } from '@/components/ui/Progress'
import { EmptyState, LoadingSkeleton } from '@/components/ui/States'
import { useTaskActions, useTasks } from '@/hooks/queries'
import { cn } from '@/lib/cn'
import { today } from '@/lib/date'
import { formatMinutes, formatTime } from '@/lib/format'

export function TodayPlan() {
  const { data, isPending } = useTasks()
  const { update } = useTaskActions()
  const tasks = (data ?? []).filter((t) => t.date === today())
  const done = tasks.filter((t) => t.done)
  const left = tasks.filter((t) => !t.done).reduce((n, t) => n + t.minutes, 0)
  return (
    <DashboardCard
      title="Today’s study plan"
      description={tasks.length ? (left ? `${formatMinutes(left)} left, ${done.length} of ${tasks.length} done` : 'Everything is done for today') : 'Nothing scheduled'}
      action={tasks.length ? <ProgressRing value={(done.length / tasks.length) * 100} size={46} stroke={5} label="Today’s progress"><span className="text-xs">{done.length}/{tasks.length}</span></ProgressRing> : undefined}
    >
      {isPending ? (
        <LoadingSkeleton className="h-52" />
      ) : tasks.length ? (
        <ul className="-mx-2 grid gap-0.5">
          {tasks.map((t) => (
            <li key={t.id}>
              <button
                type="button"
                role="checkbox"
                aria-checked={t.done}
                aria-label={t.title}
                onClick={() => update.mutate({ id: t.id, patch: { done: !t.done } })}
                className="flex w-full items-center gap-3.5 rounded-lg px-2 py-2.5 text-left transition-colors hover:bg-mint-soft"
              >
                <span className={cn('grid size-5.5 shrink-0 place-items-center rounded-full border-2 transition-colors', t.done ? 'border-teal-deep bg-teal-deep text-white' : 'border-[#b4c2bd] bg-white')}>
                  {t.done && <Check className="size-3.5" strokeWidth={3} aria-hidden />}
                </span>
                <span className="min-w-0 flex-1">
                  <span className={cn('block truncate font-medium', t.done && 'text-slate-ink line-through decoration-[#b4c2bd]')}>{t.title}</span>
                  <span className="block text-[0.8125rem] text-slate-ink">
                    {t.subject}, {t.minutes ? formatMinutes(t.minutes) : 'due'}
                  </span>
                </span>
                <span className="text-[0.8125rem] font-medium text-slate-ink tabular-nums">{formatTime(t.time)}</span>
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <EmptyState icon={CalendarPlus} title="A free day so far" body="Add one short session to keep your streak going." action={<ButtonLink to="/app/planner?new=1">Add a session</ButtonLink>} className="py-6" />
      )}
    </DashboardCard>
  )
}
