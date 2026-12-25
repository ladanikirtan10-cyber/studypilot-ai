import { useMutation } from '@tanstack/react-query'
import { Check, WandSparkles } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Button } from '@/components/ui/Button'
import { Input, Segmented } from '@/components/ui/Field'
import { Modal } from '@/components/ui/Modal'
import { useToast } from '@/context/ToastContext'
import { useTaskActions } from '@/hooks/queries'
import { cn } from '@/lib/cn'
import { addDays, fmt, today } from '@/lib/date'
import { formatMinutes, formatTime, plural } from '@/lib/format'
import { plannerService } from '@/services/plannerService'
import { SUBJECTS, type TaskInput } from '@/types'
import { KINDS } from './kinds'

/** Entries of a drafted plan, grouped by day. */
export function PlanPreview({ tasks, className }: { tasks: TaskInput[]; className?: string }) {
  const days = [...new Set(tasks.map((t) => t.date))]
  return (
    <ol className={cn('grid gap-3', className)}>
      {days.map((d) => (
        <li key={d} className="grid grid-cols-[4.25rem_1fr] gap-3">
          <span className="pt-2 text-[0.8125rem] font-semibold">{fmt(d, { month: 'short', day: 'numeric' })}</span>
          <ul className="grid gap-1.5">
            {tasks
              .filter((t) => t.date === d)
              .map((t, i) => (
                <li key={i} className={cn('flex items-baseline justify-between gap-3 rounded-md px-3 py-2 text-sm', KINDS[t.kind].chip)}>
                  <span className="min-w-0 font-semibold">{t.title}</span>
                  <span className="shrink-0 text-xs font-medium">{t.minutes ? formatMinutes(t.minutes) : formatTime(t.time)}</span>
                </li>
              ))}
          </ul>
        </li>
      ))}
    </ol>
  )
}

export function PlanModal({ open, onClose, onAdded }: { open: boolean; onClose: () => void; onAdded: (first: string) => void }) {
  const toast = useToast()
  const { create } = useTaskActions()
  const [goal, setGoal] = useState('Machine Learning exam')
  const [examDate, setExamDate] = useState(addDays(today(), 14))
  const [per, setPer] = useState<'30' | '45' | '60' | '90'>('45')
  const [subjects, setSubjects] = useState<string[]>(['Machine Learning'])
  const [errors, setErrors] = useState<Record<string, string>>({})
  const draft = useMutation({ mutationFn: plannerService.propose, onError: (e) => toast.error(e.message) })
  const { reset } = draft
  useEffect(() => {
    if (open) {
      reset()
      setErrors({})
    }
  }, [open, reset])

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    const x: Record<string, string> = {}
    if (!goal.trim()) x.goal = 'Name the exam or goal.'
    if (!examDate || examDate <= today()) x.date = 'Choose a date after today.'
    if (!subjects.length) x.subjects = 'Choose at least one subject.'
    setErrors(x)
    if (!Object.keys(x).length) draft.mutate({ goal: goal.trim(), examDate, minutesPerDay: Number(per), subjects })
  }
  const plan = draft.data
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={plan ? 'Review your plan' : 'Create a study plan'}
      description={plan ? 'Nothing is added until you confirm.' : 'Weak topics come first, and each one returns for spaced revision.'}
      footer={
        plan ? (
          <>
            <Button variant="secondary" onClick={() => draft.reset()}>
              Change details
            </Button>
            <Button
              loading={create.isPending}
              disabled={!plan.tasks.length}
              onClick={() =>
                create.mutate(plan.tasks, {
                  onSuccess: () => {
                    toast.success(`Added ${plural(plan.tasks.length, 'entry', 'entries')} to your planner`)
                    onAdded(plan.tasks[0].date)
                    onClose()
                  },
                })
              }
            >
              Add {plural(plan.tasks.length, 'entry', 'entries')} to planner
            </Button>
          </>
        ) : (
          <Button type="submit" form="plan-form" icon={WandSparkles} loading={draft.isPending}>
            Draft a plan
          </Button>
        )
      }
    >
      {plan ? (
        <>
          <p className="rounded-lg bg-mint-soft px-4 py-3 text-[0.9375rem] leading-relaxed">{plan.rationale}</p>
          <div className="mt-4 max-h-[42vh] overflow-y-auto pr-1" tabIndex={0} role="region" aria-label="Drafted entries">
            <PlanPreview tasks={plan.tasks} />
          </div>
        </>
      ) : (
        <form id="plan-form" onSubmit={submit} noValidate className="grid gap-4 sm:grid-cols-2">
          <Input label="Goal" value={goal} maxLength={70} error={errors.goal} onChange={(e) => setGoal(e.target.value)} data-autofocus />
          <Input label="Exam date" type="date" min={addDays(today(), 1)} value={examDate} error={errors.date} onChange={(e) => setExamDate(e.target.value)} />
          <div className="sm:col-span-2">
            <p className="mb-1.5 text-[0.8125rem] font-semibold">Minutes per day</p>
            <Segmented className="w-full" label="Minutes per day" value={per} onChange={setPer} options={(['30', '45', '60', '90'] as const).map((v) => ({ value: v, label: v }))} />
          </div>
          <fieldset className="sm:col-span-2">
            <legend className="mb-1.5 text-[0.8125rem] font-semibold">Subjects</legend>
            <div className="flex flex-wrap gap-2">
              {SUBJECTS.map((s) => {
                const on = subjects.includes(s)
                return (
                  <button key={s} type="button" role="checkbox" aria-checked={on} onClick={() => setSubjects((l) => (on ? l.filter((x) => x !== s) : [...l, s]))} className={cn('flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm font-semibold', on ? 'border-teal bg-mint text-teal-ink' : 'border-line-strong text-slate-ink hover:border-teal')}>
                    {on && <Check className="size-3.5" strokeWidth={3} aria-hidden />}
                    {s}
                  </button>
                )
              })}
            </div>
            {errors.subjects && <p className="mt-1.5 text-[0.8125rem] font-medium text-error-ink">{errors.subjects}</p>}
          </fieldset>
        </form>
      )}
    </Modal>
  )
}
