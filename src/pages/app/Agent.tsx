import { useQuery } from '@tanstack/react-query'
import { ArrowUp, CalendarCheck, FlaskConical, Hand, Plus, RotateCw, Square } from 'lucide-react'
import { useState } from 'react'
import { AgentOutput } from '@/components/agent/AgentOutput'
import { Timeline, Workflow } from '@/components/agent/Workflow'
import { PlanPreview } from '@/components/planner/PlanModal'
import { Badge, type Tone } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { DashboardCard } from '@/components/ui/Card'
import { ConfirmDialog } from '@/components/ui/Modal'
import { ProgressBar } from '@/components/ui/Progress'
import { keys } from '@/hooks/queries'
import { useAgent } from '@/hooks/useAgent'
import { timeAgo } from '@/lib/date'
import { plural } from '@/lib/format'
import { AGENT_STEPS, agentService } from '@/services/agentService'
import type { AgentRun } from '@/types'

const EXAMPLES = ['Prepare me for my Machine Learning examination.', 'Get me ready for a Data Structures exam in 10 days.', 'Help me revise Deep Learning by Friday.']
const RUN: Record<AgentRun['status'], { label: string; tone: Tone }> = {
  running: { label: 'Running', tone: 'teal' },
  awaiting: { label: 'Needs approval', tone: 'gold' },
  completed: { label: 'Completed', tone: 'success' },
  failed: { label: 'Failed', tone: 'error' },
  cancelled: { label: 'Stopped', tone: 'neutral' },
}

export default function Agent() {
  const { run, busy, show, start, decide, stop } = useAgent()
  const { data: history = [] } = useQuery({ queryKey: keys.runs, queryFn: agentService.history })
  const [text, setText] = useState('')
  const [confirm, setConfirm] = useState(false)
  const send = (t: string) => {
    if (!t.trim() || busy) return
    setText('')
    void start(t.trim())
  }
  const steps = run?.steps ?? AGENT_STEPS.map((s) => ({ ...s, status: 'waiting' as const }))
  const done = steps.filter((s) => s.status === 'completed').length
  const earlier = history.filter((h) => h.id !== run?.id)

  const workflow = (
    <section aria-label="Workflow">
      <h2 className="sr-only">Task breakdown</h2>
      <Workflow steps={steps} />
    </section>
  )
  const earlierRuns = !busy && earlier.length > 0 && (
      <DashboardCard title="Earlier requests">
        <ul className="-mx-2">
          {earlier.slice(0, 6).map((h) => (
            <li key={h.id}>
              <button type="button" onClick={() => { show(h); window.scrollTo(0, 0) }} className="flex w-full items-center gap-3 rounded-lg px-2 py-2.5 text-left hover:bg-mint-soft">
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium">{h.request}</span>
                  <span className="text-[0.8125rem] text-slate-ink">{timeAgo(h.createdAt)}</span>
                </span>
                <Badge tone={RUN[h.status].tone}>{RUN[h.status].label}</Badge>
              </button>
            </li>
          ))}
        </ul>
      </DashboardCard>
    )
  const note = (
    <p className="flex gap-2.5 rounded-xl border bg-white p-4 text-[0.8125rem] leading-relaxed text-slate-ink shadow-rest">
    <FlaskConical className="mt-0.5 size-4 shrink-0" aria-hidden />
    In demo mode the agent follows fixed rules over your real quiz results and documents. It does not call a language model.
  </p>
  )

  return (
    <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
      <div className="grid gap-5">
        <section aria-label="Your request" className="rounded-2xl border bg-[linear-gradient(115deg,#e4f7f1,#fbfdfc_55%,#fbf3e3)] p-5 shadow-rest sm:p-7">
          {run ? (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2 text-[0.8125rem] text-slate-ink">
                <span>You asked, {timeAgo(run.createdAt).toLowerCase()}</span>
                <Badge tone={RUN[run.status].tone}>{RUN[run.status].label}</Badge>
              </div>
              <h1 className="mt-2 text-[1.45rem] leading-snug font-bold tracking-[-0.02em]">{run.request}</h1>
              <div className="mt-4 flex items-center gap-3">
                <ProgressBar value={(done / steps.length) * 100} label="Workflow progress" className="flex-1" />
                <span role="status" className="text-[0.8125rem] font-medium tabular-nums">
                  {done} of {steps.length} steps
                </span>
              </div>
              <div className="mt-5 flex flex-wrap gap-2">
                {busy && run.status === 'running' ? (
                  <Button variant="secondary" icon={Square} onClick={stop}>
                    Stop
                  </Button>
                ) : (
                  <>
                    <Button variant="secondary" icon={Plus} onClick={() => show(null)}>
                      New request
                    </Button>
                    {(run.status === 'failed' || run.status === 'cancelled') && (
                      <Button icon={RotateCw} onClick={() => send(run.request)}>
                        Run again
                      </Button>
                    )}
                  </>
                )}
              </div>
            </>
          ) : (
            <>
              <h1 className="text-[1.65rem] leading-tight font-bold tracking-[-0.03em]">What are you preparing for?</h1>
              <p className="mt-1.5 text-slate-ink">Name the subject and a date. The agent reads your documents and results, then drafts a quiz and a plan. It asks before changing your planner.</p>
              <form
                onSubmit={(e) => {
                  e.preventDefault()
                  send(text)
                }}
                className="mt-5 flex items-end gap-2 rounded-xl border border-line-strong bg-white p-2 shadow-lift focus-within:border-teal-deep/60"
              >
                <textarea
                  aria-label="Your request"
                  rows={2}
                  value={text}
                  maxLength={300}
                  placeholder={EXAMPLES[0]}
                  onChange={(e) => setText(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault()
                      send(text)
                    }
                  }}
                  className="min-w-0 flex-1 resize-none bg-transparent px-2.5 py-1.5 outline-none placeholder:text-slate"
                />
                <button type="submit" aria-label="Start agent" disabled={!text.trim()} className="grid size-11 shrink-0 place-items-center rounded-md bg-teal-deep text-white shadow-key hover:bg-teal-ink disabled:bg-[#cfd9d6] disabled:shadow-none">
                  <ArrowUp className="size-5" aria-hidden />
                </button>
              </form>
              <div className="mt-3 flex flex-wrap gap-2">
                {EXAMPLES.map((e) => (
                  <button key={e} type="button" onClick={() => send(e)} className="rounded-full border border-line-strong bg-white/80 px-3.5 py-1.5 text-left text-[0.8125rem] font-medium hover:border-teal hover:bg-white">
                    {e}
                  </button>
                ))}
              </div>
            </>
          )}
        </section>
        {run ? workflow : note}
        {!run && earlierRuns}
      </div>
      <div className="grid gap-5 xl:sticky xl:top-24">
        {run?.status === 'awaiting' && run.result && (
          <section aria-label="Approval needed" className="rounded-xl border-2 border-gold bg-gold-soft/60 p-5 shadow-lift sm:p-6">
            <h2 className="flex items-center gap-2.5 text-lg font-semibold">
              <Hand className="size-5 text-gold-ink" aria-hidden /> Add this plan to your planner?
            </h2>
            <p className="mt-1.5 text-[0.9375rem] leading-relaxed">{run.result.summary}</p>
            <div className="mt-4 max-h-64 overflow-y-auto rounded-lg bg-white p-3" tabIndex={0} role="region" aria-label="Drafted plan">
              <PlanPreview tasks={run.result.plannedTasks} />
            </div>
            <div className="mt-4 flex flex-wrap gap-2">
              <Button icon={CalendarCheck} loading={busy} onClick={() => setConfirm(true)}>
                Add {plural(run.result.plannedTasks.length, 'entry', 'entries')}
              </Button>
              <Button variant="secondary" disabled={busy} onClick={() => void decide(run.id, false)}>
                Keep as a draft
              </Button>
            </div>
          </section>
        )}
        {run?.status === 'completed' && run.result && (
          <DashboardCard title="Your preparation pack">
            <AgentOutput result={run.result} />
          </DashboardCard>
        )}
        {run && (
          <DashboardCard title="Execution timeline" description="Working time for each step">
            <Timeline run={run} />
          </DashboardCard>
        )}
        {run ? earlierRuns : workflow}
      </div>
      <ConfirmDialog
        open={confirm}
        onClose={() => setConfirm(false)}
        title="Change your planner?"
        body={`${plural(run?.result?.plannedTasks.length ?? 0, 'entry', 'entries')} will be added to your calendar. Existing tasks stay as they are.`}
        confirmLabel="Add to planner"
        onConfirm={() => {
          setConfirm(false)
          if (run) void decide(run.id, true)
        }}
      />
    </div>
  )
}
