import { addDays, daysBetween, fmtShort, startOfWeek, today, type ISODate, weekDays } from '@/lib/date'
import { clamp } from '@/lib/format'
import { type AnalyticsReport, SUBJECTS } from '@/types'
import type { DemoData } from '../db'
import { CONCEPTS } from '../seed/concepts'

const pct = (a: number, b: number) => (b ? Math.round((a / b) * 100) : 0)
const mean = (n: number[]) => (n.length ? n.reduce((a, b) => a + b, 0) / n.length : 0)

/** Counts back from today. A day not yet studied does not break the streak. */
export function streaks(days: Set<ISODate>, on: ISODate = today()) {
  let current = 0
  for (let d = days.has(on) ? on : addDays(on, -1); days.has(d); d = addDays(d, -1)) current++
  let best = 0
  let run = 0
  let prev: ISODate | null = null
  for (const d of [...days].sort()) {
    run = prev && daysBetween(prev, d) === 1 ? run + 1 : 1
    best = Math.max(best, run)
    prev = d
  }
  return { current, best }
}

type Source = Pick<DemoData, 'sessions' | 'attempts' | 'tally'>

export function buildReport({ sessions, attempts, tally }: Source, weekStart: 0 | 1 = 1): AnalyticsReport {
  const t = today()
  const minutes = new Map<ISODate, number>()
  for (const s of sessions) minutes.set(s.date, (minutes.get(s.date) ?? 0) + s.minutes)
  const range = (from: number, to: number) => {
    let n = 0
    for (let i = from; i < to; i++) n += minutes.get(addDays(t, -i)) ?? 0
    return n
  }
  const monday = startOfWeek(t, weekStart)
  const week = weekDays(monday).map((date) => ({ date, minutes: minutes.get(date) ?? 0, previous: minutes.get(addDays(date, -7)) ?? 0 }))
  const weeks = Array.from({ length: 12 }, (_, i) => {
    const start = addDays(monday, (i - 11) * 7)
    return { start, hours: Math.round((weekDays(start).reduce((n, d) => n + (minutes.get(d) ?? 0), 0) / 60) * 10) / 10 }
  })
  const heatStart = addDays(monday, -15 * 7)
  const heatmap = Array.from({ length: daysBetween(heatStart, t) + 1 }, (_, i) => {
    const date = addDays(heatStart, i)
    return { date, minutes: minutes.get(date) ?? 0 }
  })

  const accuracy = (id: string) => (tally[id] ? pct(tally[id].correct, tally[id].total) : null)
  const mastery = SUBJECTS.map((subject) => {
    const rows = CONCEPTS.filter((c) => c.subject === subject && tally[c.id])
    const now = Math.round(mean(rows.map((c) => accuracy(c.id)!)))
    const before = Math.round(mean(rows.map((c) => tally[c.id].earlier)))
    const change = rows.length ? now - before : 0
    return { subject, mastery: now, change, predicted: clamp(Math.round(now + change * (1 - now / 130)), 0, 99) }
  })
  const gaps = CONCEPTS.filter((c) => tally[c.id])
    .map((c) => ({ topic: c.name, subject: c.subject as string, accuracy: accuracy(c.id)!, conceptId: c.id }))
    .sort((a, b) => a.accuracy - b.accuracy)

  const sorted = [...attempts].sort((a, b) => a.finishedAt.localeCompare(b.finishedAt))
  const scores = sorted.map((a) => ({ date: a.finishedAt.slice(0, 10), score: pct(a.correct, a.total), title: a.title }))
  const recentScores = scores.filter((s) => daysBetween(s.date, t) < 21).map((s) => s.score)
  const olderScores = scores.filter((s) => daysBetween(s.date, t) >= 21).map((s) => s.score)

  const studied = new Set([...minutes].filter(([, m]) => m > 0).map(([d]) => d))
  const { current, best } = streaks(studied)
  const consistency = pct(Array.from({ length: 28 }, (_, i) => addDays(t, -i)).filter((d) => studied.has(d)).length, 28)

  // Straight line from four weeks ago to today, continued with diminishing returns.
  const overall = Math.round(mean(mastery.map((m) => m.mastery)))
  const before = Math.round(mean(mastery.map((m) => m.mastery - m.change)))
  const future = Math.round(mean(mastery.map((m) => m.predicted)))
  const hasData = scores.length > 0
  const forecast = hasData
    ? [
        ...Array.from({ length: 5 }, (_, i) => ({ label: i === 4 ? 'Now' : fmtShort(addDays(t, (i - 4) * 7)), actual: Math.round(before + ((overall - before) * i) / 4), predicted: i === 4 ? overall : null })),
        ...Array.from({ length: 4 }, (_, i) => ({ label: fmtShort(addDays(t, (i + 1) * 7)), actual: null, predicted: Math.round(overall + (future - overall) * Math.sqrt((i + 1) / 4)) })),
      ]
    : []

  const mastered = CONCEPTS.filter((c) => tally[c.id]?.total >= 4 && accuracy(c.id)! >= 75)
  const weakest = [...mastery].filter((m) => m.mastery).sort((a, b) => a.mastery - b.mastery)[0]
  const strongest = [...mastery].sort((a, b) => b.mastery - a.mastery)[0]
  const insights: AnalyticsReport['insights'] = []
  if (weakest && gaps[0]) {
    const low = gaps.filter((g) => g.subject === weakest.subject).slice(0, 2)
    insights.push({
      title: `${weakest.subject} is holding your average down`,
      body: `Mastery is ${weakest.mastery}%, against ${strongest.mastery}% in ${strongest.subject}. Most of the gap comes from ${low.map((g) => g.topic.toLowerCase()).join(' and ')}. Spend 25 minutes revising ${low[0].topic.toLowerCase()} today.`,
      action: { label: 'Practice this topic', to: `/app/quiz?subject=${encodeURIComponent(low[0].subject)}&topic=${encodeURIComponent(low[0].topic)}` },
    })
    const up = [...mastery].sort((a, b) => b.change - a.change)[0]
    if (up.change > 0)
      insights.push({
        title: `${up.subject} is improving fastest`,
        body: `Up ${up.change} points in four weeks. At this pace it reaches about ${up.predicted}% in another four.`,
        action: { label: 'Keep it scheduled', to: '/app/planner' },
      })
  }
  if (studied.size)
    insights.push({
      title: consistency >= 75 ? 'Your routine is steady' : 'Shorter, more regular sessions would help',
      body: consistency >= 75
        ? `You studied on ${consistency}% of the last 28 days. Regular short sessions are what make spaced repetition work.`
        : `You studied on ${consistency}% of the last 28 days. Fifteen minutes on the missing days does more than one long session.`,
      action: { label: 'Review due flashcards', to: '/app/planner?review=1' },
    })

  const recent = ['backpropagation', 'gradient-descent', 'graphs']
    .map((id) => CONCEPTS.find((c) => c.id === id)!)
    .filter((c) => tally[c.id])
    .map((c) => ({ subject: c.subject as string, topic: c.name, conceptId: c.id, progress: accuracy(c.id)! }))

  return {
    stats: {
      studyMinutes: range(0, 28),
      studyMinutesPrev: range(28, 56),
      topicsCompleted: mastered.length,
      topicsTotal: CONCEPTS.length,
      topicsThisWeek: mastered.filter((c) => tally[c.id].earlier < 75).length,
      averageScore: Math.round(mean(recentScores)),
      averageScorePrev: Math.round(mean(olderScores)),
      streak: current,
      bestStreak: best,
    },
    week, weeks, heatmap, scores, mastery: hasData ? mastery : [], gaps, forecast, consistency, insights, recent,
  }
}
