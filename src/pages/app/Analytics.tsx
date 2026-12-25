import { ArrowRight, BarChart3, Gauge, Lightbulb, TrendingDown, TrendingUp, Trophy } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { Link, useLocation } from 'react-router'
import { ChartCard } from '@/components/charts/ChartCard'
import { ColumnChart, LineAreaChart, MasteryChart, S1, S2, type Series } from '@/components/charts/Charts'
import { StudyHeatmap } from '@/components/charts/Heatmap'
import { StatCard } from '@/components/dashboard/StatCard'
import { KnowledgeGraph } from '@/components/three/scenes'
import { ButtonLink } from '@/components/ui/Button'
import { Card, DashboardCard } from '@/components/ui/Card'
import { ProgressBar } from '@/components/ui/Progress'
import { ProgressCard } from '@/components/ui/ProgressCard'
import { EmptyState, ErrorState, PageSkeleton } from '@/components/ui/States'
import { useReport } from '@/hooks/queries'
import { cn } from '@/lib/cn'
import { fmt, fmtShort } from '@/lib/date'
import { formatMinutes, plural } from '@/lib/format'
import { conceptGraph } from '@/lib/graphLayout'
import { conceptById } from '@/services/mock/seed/concepts'
import type { AnalyticsReport, KnowledgeGap } from '@/types'

const WEEK: Series[] = [
  { key: 'previous', label: 'Last week', color: '#b9c8c4' },
  { key: 'minutes', label: 'This week', color: S1 },
]
const MASTERY: Series[] = [
  { key: 'mastery', label: 'Now', color: S1 },
  { key: 'previous', label: 'Four weeks ago', color: S2, dashed: true },
]
const FORECAST: Series[] = [
  { key: 'actual', label: 'So far', color: S1, area: true },
  { key: 'predicted', label: 'Predicted', color: S2, dashed: true },
]
const percent = (v: number) => `${v}%`

const LEVELS = [
  { tone: 'teal', label: '75% or more', dot: 'bg-teal-deep' },
  { tone: 'mint', label: '50 to 74%, or not tested', dot: 'bg-[#8fdccf]' },
  { tone: 'gold', label: 'Under 50%', dot: 'bg-gold' },
] as const

function KnowledgeMap({ gaps }: { gaps: KnowledgeGap[] }) {
  const score = useMemo(() => new Map(gaps.map((g) => [g.conceptId, g.accuracy])), [gaps])
  const graph = useMemo(
    () =>
      conceptGraph((id) => {
        const a = score.get(id)
        return a === undefined ? 'mint' : a >= 75 ? 'teal' : a >= 50 ? 'mint' : 'gold'
      }),
    [score],
  )
  const [id, setId] = useState(() => graph.nodes.reduce((low, n) => ((score.get(n.id) ?? 101) < (score.get(low) ?? 101) ? n.id : low), graph.nodes[0].id))
  const c = conceptById.get(id)!
  const a = score.get(id)
  const links = graph.edges.filter((e) => e.from === id || e.to === id).map((e) => (e.from === id ? e.to : e.from))
  return (
    <Card id="map" aria-label="Knowledge map" className="scroll-mt-24 overflow-hidden !p-0">
      <div className="grid lg:grid-cols-[1.8fr_1fr]">
        <div className="bg-[radial-gradient(70%_70%_at_50%_50%,#f0faf7,transparent)]">
          <div className="flex flex-wrap items-start justify-between gap-3 p-5 pb-0 sm:p-6 sm:pb-0">
            <div>
              <h2 className="text-[1.0625rem] font-semibold">Knowledge map</h2>
              <p className="text-[0.8125rem] text-slate-ink">Concepts colored by your quiz accuracy</p>
            </div>
            <ul className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-ink">
              {LEVELS.map((l) => (
                <li key={l.tone} className="flex items-center gap-1.5">
                  <span aria-hidden className={cn('size-2.5 rounded-full', l.dot)} />
                  {l.label}
                </li>
              ))}
            </ul>
          </div>
          <KnowledgeGraph {...graph} selected={id} onSelect={setId} className="h-[380px] sm:h-[460px]" />
        </div>
        <div className="border-t bg-ivory/70 p-5 sm:p-6 lg:border-t-0 lg:border-l" aria-live="polite">
          <p className="text-[0.8125rem] text-slate-ink">{c.subject}</p>
          <h3 className="mt-0.5 text-xl font-semibold tracking-[-0.015em]">{c.name}</h3>
          <div className="mt-3 flex items-center gap-3">
            <ProgressBar value={a ?? 0} label={`${c.name} accuracy`} tone={(a ?? 0) < 55 ? 'gold' : 'teal'} className="flex-1" />
            <span className="text-sm font-semibold">{a === undefined ? 'Not tested' : `${a}%`}</span>
          </div>
          <p className="mt-4 font-read leading-relaxed">{c.definition}</p>
          <h4 className="mt-5 text-sm font-semibold">Connects to</h4>
          <ul className="mt-2 flex flex-wrap gap-2">
            {links.map((l) => (
              <li key={l}>
                <button type="button" onClick={() => setId(l)} className="rounded-full border border-line-strong bg-white px-3 py-1 text-[0.8125rem] font-semibold hover:border-teal hover:bg-mint-soft">
                  {conceptById.get(l)!.name}
                </button>
              </li>
            ))}
          </ul>
          <div className="mt-6 flex flex-wrap gap-2">
            <ButtonLink size="sm" to={`/app/quiz?subject=${encodeURIComponent(c.subject)}&topic=${encodeURIComponent(c.name)}`}>
              Practice this
            </ButtonLink>
            <ButtonLink size="sm" variant="secondary" to={`/app/tutor?ask=${encodeURIComponent(`Explain ${c.name.toLowerCase()}`)}`}>
              Explain it
            </ButtonLink>
          </div>
        </div>
      </div>
    </Card>
  )
}

function Insights({ items }: { items: AnalyticsReport['insights'] }) {
  return (
    <section aria-label="What your data shows" className="rounded-xl border border-[#ecdcb6] bg-[linear-gradient(120deg,#fbf4e4,#fffdf8_50%,#eff9f6)] p-5 shadow-rest sm:p-6">
      <h2 className="flex items-center gap-2.5 text-[1.0625rem] font-semibold">
        <Lightbulb className="size-5 text-gold-ink" aria-hidden /> What your data shows
      </h2>
      <ul className="mt-4 grid gap-5 md:grid-cols-3 md:gap-0 md:divide-x md:divide-[#ecdcb6]">
        {items.map((i) => (
          <li key={i.title} className="flex flex-col md:px-5 md:first:pl-0 md:last:pr-0">
            <h3 className="leading-snug font-semibold">{i.title}</h3>
            <p className="mt-1.5 text-sm leading-relaxed text-slate-ink">{i.body}</p>
            <Link to={i.action.to} className="mt-auto inline-flex items-center gap-1.5 pt-3 text-sm font-semibold text-teal-deep hover:underline">
              {i.action.label} <ArrowRight className="size-3.5" aria-hidden />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}

export default function Analytics() {
  const { data: r, error, refetch } = useReport()
  const { hash } = useLocation()
  const ready = !!r
  useEffect(() => {
    if (ready && hash === '#map') requestAnimationFrame(() => document.getElementById('map')?.scrollIntoView({ block: 'start' }))
  }, [ready, hash])
  if (error) return <ErrorState error={error} onRetry={refetch} />
  if (!r) return <PageSkeleton />
  if (!r.scores.length && !r.heatmap.some((d) => d.minutes))
    return <EmptyState icon={BarChart3} title="No study data yet" body="Finish a quiz or complete a study session and your trends will build up here." action={<ButtonLink to="/app/quiz">Take a quiz</ButtonLink>} className="py-24" />

  const ranked = [...r.mastery].sort((a, b) => b.mastery - a.mastery)
  const row = (m: (typeof ranked)[number]) => ({ label: m.subject, value: m.mastery, note: m.change ? `${m.change > 0 ? '+' : '−'}${Math.abs(m.change)} pts` : undefined, to: `/app/quiz?subject=${encodeURIComponent(m.subject)}` })
  const week = r.week.map((d) => ({ ...d, day: fmt(d.date, { weekday: 'short' }), full: fmt(d.date, { weekday: 'long', month: 'short', day: 'numeric' }) }))
  const weeks = r.weeks.map((w) => ({ ...w, label: fmtShort(w.start), full: `Week of ${fmtShort(w.start)}` }))
  const scores = r.scores.map((s, i) => ({ ...s, i, label: fmtShort(s.date), full: `${s.title}, ${fmtShort(s.date)}` }))
  const soon = r.forecast.at(-1)?.predicted
  const now = r.forecast.find((f) => f.label === 'Now')?.actual
  const total = r.week.reduce((n, d) => n + d.minutes, 0)
  const before = r.week.reduce((n, d) => n + d.previous, 0)
  const weekTrend = Math.round((total - before) / 6) / 10

  return (
    <div className="grid gap-5">
      <h1 className="sr-only">Learning analytics</h1>
      <Insights items={r.insights} />
      <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Study time this week" value={Math.round(total / 6) / 10} unit="hr" icon={BarChart3} tone="teal" trend={weekTrend} trendLabel={`${weekTrend > 0 ? '+' : weekTrend < 0 ? '−' : ''}${Math.abs(weekTrend)} hr`} detail="on all of last week" />
        <StatCard label="Learning consistency" value={r.consistency} unit="%" icon={Gauge} tone="sky" trend={0} trendLabel={plural(Math.round((r.consistency / 100) * 28), 'day')} detail="studied of the last 28" />
        <StatCard label="Strongest topic" value={ranked[0]?.mastery ?? 0} unit="%" icon={Trophy} tone="gold" trend={ranked[0]?.change ?? 0} trendLabel={`${ranked[0]?.change ?? 0} pts`} detail={ranked[0]?.subject ?? ''} />
        <StatCard label="Weakest topic" value={ranked.at(-1)?.mastery ?? 0} unit="%" icon={TrendingDown} tone="peach" trend={ranked.at(-1)?.change ?? 0} trendLabel={`${ranked.at(-1)?.change ?? 0} pts`} detail={ranked.at(-1)?.subject ?? ''} />
      </div>
      <div className="grid gap-5 lg:grid-cols-2">
        <ChartCard title="Weekly study hours" description={`${formatMinutes(total)} so far this week`} legend={WEEK} table={{ columns: ['Day', 'This week (min)', 'Last week (min)'], rows: week.map((d) => [d.full, d.minutes, d.previous]) }}>
          <ColumnChart data={week} x="day" titleKey="full" series={WEEK} format={formatMinutes} unit="m" label="Minutes studied each day" />
        </ChartCard>
        <ChartCard title="Monthly learning trend" description="Hours studied per week, last 12 weeks" height={284} table={{ columns: ['Week of', 'Hours'], rows: weeks.map((w) => [w.label, w.hours]) }}>
          <LineAreaChart data={weeks} x="label" titleKey="full" series={[{ key: 'hours', label: 'Study time', color: S1, area: true }]} format={(v) => `${v} hr`} unit="h" label="Hours studied per week" />
        </ChartCard>
        <ChartCard title="Quiz performance" description="Score for each quiz, oldest to newest" height={284} table={{ columns: ['Quiz', 'Date', 'Score'], rows: scores.map((s) => [s.title, s.label, `${s.score}%`]) }}>
          <LineAreaChart data={scores} x="label" titleKey="full" series={[{ key: 'score', label: 'Score', color: S1 }]} domain={[0, 100]} format={percent} unit="%" label="Quiz scores" />
        </ChartCard>
        <ChartCard title="Topic mastery" description="Now, against four weeks ago" legend={MASTERY} table={{ columns: ['Topic', 'Now', 'Four weeks ago'], rows: r.mastery.map((m) => [m.subject, `${m.mastery}%`, `${m.mastery - m.change}%`]) }}>
          <MasteryChart data={r.mastery.map((m) => ({ ...m, previous: m.mastery - m.change }))} series={MASTERY} label="Topic mastery" />
        </ChartCard>
      </div>
      <KnowledgeMap gaps={r.gaps} />
      <div className="grid gap-5 lg:grid-cols-[1.35fr_1fr]">
        <DashboardCard title="Knowledge gaps" description="Concepts with the lowest quiz accuracy">
          <ul className="grid gap-1">
            {r.gaps.slice(0, 5).map((g) => (
              <li key={g.topic} className="grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-2 border-b py-3 last:border-0 sm:grid-cols-[1.2fr_1fr_auto]">
                <span className="min-w-0">
                  <span className="block truncate font-medium">{g.topic}</span>
                  <span className="text-[0.8125rem] text-slate-ink">{g.subject}</span>
                </span>
                <span className="flex items-center gap-3 max-sm:col-span-2 max-sm:row-start-2">
                  <ProgressBar value={g.accuracy} label={`${g.topic} accuracy`} tone={g.accuracy < 55 ? 'gold' : 'teal'} className="flex-1" />
                  <span className="w-10 text-right text-sm font-semibold tabular-nums">{g.accuracy}%</span>
                </span>
                <ButtonLink size="sm" variant="secondary" to={`/app/quiz?subject=${encodeURIComponent(g.subject)}&topic=${encodeURIComponent(g.topic)}`}>
                  Practice
                </ButtonLink>
              </li>
            ))}
          </ul>
        </DashboardCard>
        <ChartCard title="Predicted progress" description={soon && now ? `Average mastery should reach about ${soon}% in four weeks, from ${now}% now` : 'Needs quiz results first'} legend={FORECAST} height={270} table={{ columns: ['Date', 'So far', 'Predicted'], rows: r.forecast.map((f) => [f.label, f.actual === null ? '' : `${f.actual}%`, f.predicted === null ? '' : `${f.predicted}%`]) }}>
          <LineAreaChart data={r.forecast} x="label" series={FORECAST} domain={[0, 100]} format={percent} unit="%" label="Predicted mastery" />
        </ChartCard>
      </div>
      <div className="grid gap-5 lg:grid-cols-2">
        <ProgressCard title="Strongest topics" rows={ranked.slice(0, 2).map(row)} />
        <ProgressCard title="Weakest topics" rows={ranked.slice(-2).reverse().map(row)} />
      </div>
      <DashboardCard title="Learning consistency" description="Study time each day, last 16 weeks" action={<TrendingUp className="size-5 text-teal-deep" aria-hidden />}>
        <StudyHeatmap days={r.heatmap} />
      </DashboardCard>
    </div>
  )
}
