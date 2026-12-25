import { ArrowRight, BookOpenCheck, CalendarPlus, Clock, Flame, type LucideIcon, MessageCircle, Sparkles, Target, Upload } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'
import { ChartCard } from '@/components/charts/ChartCard'
import { ColumnChart, S1, type Series } from '@/components/charts/Charts'
import { AIRecommendation } from '@/components/dashboard/AIRecommendation'
import { StatCard } from '@/components/dashboard/StatCard'
import { TodayPlan } from '@/components/dashboard/TodayPlan'
import { StudyBook } from '@/components/three/scenes'
import { ButtonLink } from '@/components/ui/Button'
import { DashboardCard } from '@/components/ui/Card'
import { Segmented } from '@/components/ui/Field'
import { ProgressBar } from '@/components/ui/Progress'
import { ProgressCard } from '@/components/ui/ProgressCard'
import { EmptyState, ErrorState, PageSkeleton } from '@/components/ui/States'
import { useAuth } from '@/context/AuthContext'
import { useReport } from '@/hooks/queries'
import { fmt } from '@/lib/date'
import { formatMinutes, plural } from '@/lib/format'

const QUICK: { label: string; icon: LucideIcon; to: string }[] = [
  { label: 'Ask AI Tutor', icon: MessageCircle, to: '/app/tutor' },
  { label: 'Upload Notes', icon: Upload, to: '/app/library?upload=1' },
  { label: 'Generate Quiz', icon: Sparkles, to: '/app/quiz' },
  { label: 'Create Study Plan', icon: CalendarPlus, to: '/app/planner?plan=1' },
]
const greeting = () => {
  const h = new Date().getHours()
  return h >= 5 && h < 12 ? 'Good morning' : h >= 12 && h < 17 ? 'Good afternoon' : 'Good evening'
}
const COMPARE: Series[] = [
  { key: 'previous', label: 'Last week', color: '#b9c8c4' },
  { key: 'minutes', label: 'This week', color: S1 },
]
const signed = (n: number, unit = '') => `${n > 0 ? '+' : n < 0 ? '−' : ''}${Math.abs(n)}${unit}`

export default function Dashboard() {
  const { user } = useAuth()
  const { data: r, error, refetch } = useReport()
  const [compare, setCompare] = useState<'week' | 'both'>('both')
  if (error) return <ErrorState error={error} onRetry={refetch} />
  if (!r) return <PageSkeleton />
  const s = r.stats
  const hours = Math.round((s.studyMinutes / 60) * 10) / 10
  const hourTrend = Math.round((s.studyMinutes - s.studyMinutesPrev) / 6) / 10
  const scoreTrend = s.averageScorePrev ? s.averageScore - s.averageScorePrev : 0
  const week = r.week.map((d) => ({ ...d, day: fmt(d.date, { weekday: 'short' }), full: fmt(d.date, { weekday: 'long', month: 'short', day: 'numeric' }) }))
  const series = compare === 'both' ? COMPARE : COMPARE.slice(1)

  return (
    <div className="grid gap-5">
      <section className="relative overflow-hidden rounded-2xl border bg-[radial-gradient(70%_120%_at_88%_10%,#fbeedd,transparent_70%),linear-gradient(110deg,#ddf5ee,#f4fbf8_52%,#fafaf7)] shadow-rest">
        <div className="relative z-10 p-6 sm:p-8 md:max-w-[62%] lg:py-10">
          <p className="font-medium text-teal-ink">{user?.name.split(' ')[0]}, here is your week so far.</p>
          <h1 className="mt-1.5 text-[clamp(1.6rem,3vw,2.35rem)] leading-[1.12] font-bold tracking-[-0.03em]">{greeting()}! Ready to learn something new?</h1>
          <p className="mt-2.5 text-[1.0625rem] text-slate-ink">Your next learning breakthrough starts here.</p>
          <div className="mt-6 flex flex-wrap gap-2.5">
            {QUICK.map(({ label, icon, to }, i) => (
              <ButtonLink key={label} to={to} icon={icon} variant={i ? 'secondary' : 'primary'}>
                {label}
              </ButtonLink>
            ))}
          </div>
        </div>
        <StudyBook spread={1} close className="!absolute inset-y-0 right-0 hidden w-[40%] md:block" />
      </section>

      <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Total study hours" value={hours} unit="hr" icon={Clock} tone="teal" trend={hourTrend} trendLabel={signed(hourTrend, ' hr')} detail="on the previous 4 weeks" />
        <StatCard label="Topics completed" value={s.topicsCompleted} unit={`of ${s.topicsTotal}`} icon={BookOpenCheck} tone="sky" trend={s.topicsThisWeek} trendLabel={signed(s.topicsThisWeek)} detail="in the last 4 weeks" />
        <StatCard label="Average quiz score" value={s.averageScore} unit="%" icon={Target} tone="gold" trend={scoreTrend} trendLabel={signed(scoreTrend, ' pts')} detail="on earlier quizzes" />
        <StatCard label="Current learning streak" value={s.streak} unit={s.streak === 1 ? 'day' : 'days'} icon={Flame} tone="peach" trend={s.streak >= s.bestStreak && s.streak > 0 ? 1 : 0} trendLabel={s.streak >= s.bestStreak && s.streak > 0 ? 'Personal best' : plural(Math.max(0, s.bestStreak - s.streak), 'day')} detail={s.streak >= s.bestStreak ? '' : 'short of your best'} />
      </div>

      <div className="grid gap-5 xl:grid-cols-[1.7fr_1fr]">
        <ChartCard
          title="Learning progress"
          description={
            <span className="flex flex-wrap items-center gap-3 pt-1.5">
              <Segmented label="Compare" value={compare} onChange={setCompare} options={[{ value: 'both', label: 'Compare weeks' }, { value: 'week', label: 'This week' }]} />
              {formatMinutes(r.week.reduce((n, d) => n + d.minutes, 0))} this week
            </span>
          }
          legend={compare === 'both' ? COMPARE : undefined}
          table={{ columns: ['Day', 'This week (min)', 'Last week (min)'], rows: week.map((d) => [d.full, d.minutes, d.previous]) }}
        >
          <ColumnChart data={week} x="day" titleKey="full" series={series} format={formatMinutes} label="Minutes studied each day" unit="m" />
        </ChartCard>
        <AIRecommendation insights={r.insights} />
      </div>

      <div className="grid gap-5 lg:grid-cols-2 xl:grid-cols-3">
        <TodayPlan />
        <ProgressCard
          title="Topic mastery"
          description="From your quiz answers. Choose one to practice it."
          rows={r.mastery.map((m) => ({ label: m.subject, value: m.mastery, note: m.change ? `${signed(m.change)} pts` : undefined, to: `/app/quiz?subject=${encodeURIComponent(m.subject)}` }))}
          empty={<EmptyState icon={Target} title="No results yet" body="Your first quiz sets a starting point for each subject." action={<ButtonLink to="/app/quiz">Take a quiz</ButtonLink>} className="py-6" />}
        />
        <DashboardCard title="Continue learning" description="Recently studied" className="lg:col-span-2 xl:col-span-1">
          {r.recent.length ? (
            <ul className="grid gap-3 lg:grid-cols-3 xl:grid-cols-1">
              {r.recent.map((c) => (
                <li key={c.conceptId} className="rounded-lg border bg-ivory p-4">
                  <p className="text-[0.8125rem] text-slate-ink">{c.subject}</p>
                  <p className="mt-0.5 font-semibold">{c.topic}</p>
                  <div className="mt-3 flex items-center gap-3">
                    <ProgressBar value={c.progress} label={`${c.topic} progress`} className="flex-1" />
                    <span className="text-[0.8125rem] font-semibold tabular-nums">{c.progress}%</span>
                  </div>
                  <Link to={`/app/tutor?ask=${encodeURIComponent(`Explain ${c.topic.toLowerCase()}`)}`} className="mt-3 inline-flex items-center gap-1.5 text-sm font-semibold text-teal-deep hover:underline">
                    Continue learning <ArrowRight className="size-3.5" aria-hidden />
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState icon={BookOpenCheck} title="Start with one topic" body="Topics you study will wait for you here." action={<ButtonLink to="/app/tutor">Ask the tutor</ButtonLink>} className="py-6" />
          )}
        </DashboardCard>
      </div>
    </div>
  )
}
