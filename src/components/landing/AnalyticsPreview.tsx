import { useMemo } from 'react'
import { ChartCard } from '@/components/charts/ChartCard'
import { LineAreaChart, MasteryChart, S1, S2, type Series } from '@/components/charts/Charts'
import { Badge } from '@/components/ui/Badge'
import { fmtShort } from '@/lib/date'
import { buildReport } from '@/services/mock/engine/analytics'
import { seedAttempts, seedSessions, seedTally } from '@/services/mock/seed/activity'
import { DemoButton } from './DemoButton'
import { Section } from './Section'

const MASTERY: Series[] = [
  { key: 'mastery', label: 'Now', color: S1 },
  { key: 'previous', label: 'Four weeks ago', color: S2, dashed: true },
]

export function AnalyticsPreview() {
  const r = useMemo(() => buildReport({ sessions: seedSessions(), attempts: seedAttempts(), tally: seedTally() }), [])
  const weeks = r.weeks.map((w) => ({ ...w, label: fmtShort(w.start), full: `Week of ${fmtShort(w.start)}` }))
  return (
    <Section id="analytics" title="Know what to study before you sit down" intro="Every quiz and session adds to a picture of what you know, what is slipping, and what an extra 25 minutes would fix.">
      <div className="grid gap-5 lg:grid-cols-[1.5fr_1fr]">
        <ChartCard title="Study time" description="Hours per week, last 12 weeks" height={300} table={{ columns: ['Week of', 'Hours'], rows: weeks.map((w) => [w.label, w.hours]) }}>
          <LineAreaChart data={weeks} x="label" titleKey="full" series={[{ key: 'hours', label: 'Study time', color: S1, area: true }]} format={(v) => `${v} hr`} unit="h" label="Hours studied per week" />
        </ChartCard>
        <ChartCard title="Topic mastery" legend={MASTERY} height={290} table={{ columns: ['Topic', 'Now', 'Four weeks ago'], rows: r.mastery.map((m) => [m.subject, `${m.mastery}%`, `${m.mastery - m.change}%`]) }}>
          <MasteryChart data={r.mastery.map((m) => ({ ...m, previous: m.mastery - m.change }))} series={MASTERY} label="Topic mastery" />
        </ChartCard>
      </div>
      <div className="mt-5 flex flex-col items-start justify-between gap-5 rounded-xl border border-[#ecdcb6] bg-[linear-gradient(110deg,#fbf4e4,#fffdf8_55%,#eff9f6)] p-6 sm:flex-row sm:items-center">
        <div className="max-w-2xl">
          <p className="font-semibold">{r.insights[0].title}</p>
          <p className="mt-1 text-slate-ink">{r.insights[0].body}</p>
        </div>
        <DemoButton variant="secondary" to="/app/analytics">
          Open the full dashboard
        </DemoButton>
      </div>
      <Badge className="mt-4">Sample data from the demo account</Badge>
    </Section>
  )
}
