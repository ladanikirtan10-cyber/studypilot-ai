import { CalendarCheck, CalendarDays, FileText, ListChecks } from 'lucide-react'
import { Link } from 'react-router'
import { PlanPreview } from '@/components/planner/PlanModal'
import { Badge } from '@/components/ui/Badge'
import { ButtonLink } from '@/components/ui/Button'
import { ProgressBar } from '@/components/ui/Progress'
import { plural } from '@/lib/format'
import type { AgentResult } from '@/types'

export function AgentOutput({ result: r }: { result: AgentResult }) {
  return (
    <div className="grid gap-6">
      <p className="text-[1.0625rem] leading-relaxed">{r.summary}</p>
      <section>
        <h3 className="font-semibold">Work on these first</h3>
        <ul className="mt-2.5 grid gap-3 sm:grid-cols-2">
          {r.weakTopics.map((w) => (
            <li key={w.topic} className="rounded-lg border bg-ivory p-3.5">
              <span className="flex justify-between gap-2 text-sm font-semibold">
                {w.topic} <span className="tabular-nums">{w.accuracy}%</span>
              </span>
              <ProgressBar value={w.accuracy} label={`${w.topic} accuracy`} tone={w.accuracy < 55 ? 'gold' : 'teal'} className="mt-2" />
            </li>
          ))}
        </ul>
      </section>
      {r.sources.length > 0 && (
        <section>
          <h3 className="font-semibold">Read these pages</h3>
          <ul className="mt-2 grid gap-1">
            {r.sources.map((s) => (
              <li key={s.id}>
                <Link to={`/app/library/${s.documentId}?page=${s.page}&passage=${s.id}`} className="-mx-2 flex items-center gap-2.5 rounded-md px-2 py-2 text-sm hover:bg-mint-soft">
                  <FileText className="size-4 shrink-0 text-teal-deep" aria-hidden />
                  <span className="min-w-0 flex-1 truncate font-medium">{s.documentName}</span>
                  <span className="shrink-0 text-slate-ink">Page {s.page}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
      <section>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-semibold">Study plan</h3>
          <Badge tone={r.planSaved ? 'success' : 'gold'} icon={r.planSaved ? CalendarCheck : CalendarDays}>
            {r.planSaved ? 'In your planner' : 'Draft, not saved'}
          </Badge>
        </div>
        <div className="mt-3 max-h-80 overflow-y-auto pr-1" tabIndex={0} role="region" aria-label={`Study plan, ${plural(r.plannedTasks.length, 'entry', 'entries')}`}>
          <PlanPreview tasks={r.plannedTasks} />
        </div>
      </section>
      <div className="flex flex-wrap gap-2 border-t pt-5">
        {r.quizId && (
          <ButtonLink icon={ListChecks} to={`/app/quiz?quiz=${r.quizId}`}>
            Start the practice quiz
          </ButtonLink>
        )}
        {r.planSaved && (
          <ButtonLink icon={CalendarDays} variant="secondary" to={`/app/planner?date=${r.plannedTasks[0]?.date ?? ''}`}>
            Open planner
          </ButtonLink>
        )}
      </div>
    </div>
  )
}
