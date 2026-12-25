import { AnimatePresence, motion } from 'framer-motion'
import { BarChart3, BrainCircuit, CalendarDays, Check, Circle, FileSearch, Flag, Hand, ListChecks, Loader2, type LucideIcon, MessageSquareText, X } from 'lucide-react'
import { Badge, type Tone } from '@/components/ui/Badge'
import { cn } from '@/lib/cn'
import type { AgentRun, AgentStep, StepStatus } from '@/types'

const ICONS: Record<string, LucideIcon> = { understand: MessageSquareText, search: FileSearch, mastery: BarChart3, weak: BrainCircuit, quiz: ListChecks, plan: CalendarDays, result: Flag }
export const STATUS: Record<StepStatus, { label: string; tone: Tone; icon: LucideIcon }> = {
  waiting: { label: 'Waiting', tone: 'neutral', icon: Circle },
  running: { label: 'Running', tone: 'teal', icon: Loader2 },
  awaiting: { label: 'Needs approval', tone: 'gold', icon: Hand },
  completed: { label: 'Completed', tone: 'success', icon: Check },
  failed: { label: 'Failed', tone: 'error', icon: X },
}
const seconds = (s: AgentStep) => (s.startedAt && s.finishedAt ? `${((s.finishedAt - s.startedAt) / 1000).toFixed(1)} s` : null)

/** Step cards joined by a line that fills as the work moves down it. */
export function Workflow({ steps }: { steps: AgentStep[] }) {
  return (
    <ol className="grid">
      {steps.map((s, i) => {
        const Icon = ICONS[s.id] ?? Circle
        const st = STATUS[s.status]
        const live = s.status === 'running' || s.status === 'awaiting'
        return (
          <li key={s.id} className="relative grid grid-cols-[2.75rem_1fr] gap-3 pb-3 last:pb-0 sm:gap-4">
            {i < steps.length - 1 && (
              <span aria-hidden className="absolute top-11 bottom-0 left-[1.3125rem] w-0.5 bg-line-strong">
                <motion.span className="block w-full bg-teal" initial={false} animate={{ height: s.status === 'completed' ? '100%' : '0%' }} transition={{ duration: 0.45 }} />
              </span>
            )}
            <span className={cn('relative z-10 grid size-11 place-items-center rounded-full border-2 bg-white transition-colors duration-300', s.status === 'completed' ? 'border-teal bg-mint text-teal-ink' : s.status === 'running' ? 'border-teal text-teal-deep' : s.status === 'awaiting' ? 'border-gold bg-gold-soft text-gold-ink' : s.status === 'failed' ? 'border-error bg-error-soft text-error-ink' : 'border-line-strong text-slate-ink')}>
              {s.status === 'running' && <span aria-hidden className="absolute -inset-1.5 animate-ping rounded-full border-2 border-teal/40 [animation-duration:1.8s]" />}
              <Icon className="size-5" aria-hidden />
            </span>
            <div className={cn('rounded-xl border px-4 py-3 transition-[background-color,box-shadow,border-color] duration-300', live ? 'border-teal/50 bg-white shadow-lift' : s.status === 'waiting' ? 'border-dashed bg-white/50' : 'bg-white')}>
              <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
                <h3 className="font-semibold">{s.title}</h3>
                <Badge tone={st.tone} icon={st.icon} className={cn(s.status === 'running' && '[&_svg]:animate-spin')}>
                  {st.label}
                </Badge>
              </div>
              <AnimatePresence mode="wait" initial={false}>
                <motion.p key={s.detail ?? 'd'} initial={{ opacity: 0 }} animate={{ opacity: 1 }} className={cn('mt-0.5 text-sm', s.status === 'failed' ? 'text-error-ink' : 'text-slate-ink')}>
                  {s.detail ?? s.description}
                </motion.p>
              </AnimatePresence>
            </div>
          </li>
        )
      })}
    </ol>
  )
}

/** When each step ran, to scale. */
export function Timeline({ run }: { run: AgentRun }) {
  const ran = run.steps.filter((s) => s.startedAt)
  if (!ran.length) return <p className="text-sm text-slate-ink">Times appear here once the first step starts.</p>
  // Time spent waiting for approval is not work, so each bar starts where the last ended.
  let at = 0
  const bars = ran.map((s) => {
    const length = s.id === 'plan' ? 1000 : (s.finishedAt ?? Date.now()) - s.startedAt!
    const b = { s, from: at, length: Math.max(length, 120) }
    at += b.length
    return b
  })
  return (
    <ul className="grid gap-2">
      {bars.map(({ s, from, length }) => (
        <li key={s.id} className="grid grid-cols-[11rem_1fr_3rem] items-center gap-3 text-[0.8125rem]">
          <span className="truncate font-medium">{s.title}</span>
          <span className="relative h-2 rounded-full bg-line">
            <motion.span initial={{ width: 0 }} animate={{ width: `${Math.max(3, (length / at) * 100)}%` }} className={cn('absolute inset-y-0 rounded-full', s.status === 'failed' ? 'bg-error' : s.status === 'awaiting' ? 'bg-gold' : 'bg-teal')} style={{ left: `${(from / at) * 100}%` }} />
          </span>
          <span className="text-right text-slate-ink tabular-nums">{s.status === 'awaiting' ? 'Paused' : s.id === 'plan' ? '1.0 s' : (seconds(s) ?? '')}</span>
        </li>
      ))}
    </ul>
  )
}
