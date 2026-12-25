import { addDays, daysBetween, today, type ISODate } from '@/lib/date'
import { clamp, formatMinutes, plural } from '@/lib/format'
import type { PlanProposal, PlanRequest, TaskInput } from '@/types'
import { CONCEPTS } from '../seed/concepts'
import type { Tally } from '../seed/activity'

/**
 * Lays out a plan up to an exam. Weak concepts come first and get more time,
 * each one returns after 2 and then 5 days, and the final day is review only.
 */
export function buildPlan(req: PlanRequest, tally: Tally, from: ISODate = today()): PlanProposal {
  const days = daysBetween(from, req.examDate)
  const accuracy = (id: string) => (tally[id]?.total ? tally[id].correct / tally[id].total : 0.5)
  const topics = CONCEPTS.filter((c) => req.subjects.includes(c.subject)).sort((a, b) => accuracy(a.id) - accuracy(b.id))
  const tasks: TaskInput[] = []
  if (days < 1 || !topics.length) return { rationale: 'Choose a date after today and at least one subject.', tasks }

  const horizon = Math.min(days, 21)
  const used = new Map<ISODate, number>()
  const add = (offset: number, t: Pick<TaskInput, 'title' | 'subject' | 'kind' | 'minutes'>) => {
    const date = addDays(from, offset)
    const before = used.get(date) ?? 0
    if (before + t.minutes > req.minutesPerDay + 5) return false
    const start = 17 * 60 + before + (before ? 10 : 0)
    used.set(date, before + t.minutes)
    tasks.push({ ...t, date, time: `${String(Math.floor(start / 60)).padStart(2, '0')}:${String(start % 60).padStart(2, '0')}`, done: false, remind: t.kind !== 'study' })
    return true
  }

  // Offsets from `from`: study fills [first, last], and the day before the exam is review only.
  const first = horizon <= 2 ? 0 : 1
  const last = Math.max(first, horizon - 2)
  if (horizon >= 2)
    add(horizon - 1, { title: `Final review: ${topics.slice(0, 2).map((t) => t.name.toLowerCase()).join(' and ')}`, subject: topics[0].subject, kind: 'revision', minutes: Math.min(req.minutesPerDay, 60) })

  let cursor = first
  for (const t of topics) {
    const name = t.name.toLowerCase()
    const minutes = clamp(Math.round((req.minutesPerDay * (accuracy(t.id) < 0.6 ? 0.7 : 0.5)) / 5) * 5, 15, 60)
    const span = last - first + 1
    for (let tries = 0; tries < span; tries++) {
      const offset = first + ((cursor - first + tries) % span)
      if (!add(offset, { title: `Study ${name}`, subject: t.subject, kind: 'study', minutes })) continue
      cursor = offset + 1
      for (const gap of [2, 5]) if (offset + gap <= last) add(offset + gap, { title: `Revise ${name}`, subject: t.subject, kind: 'revision', minutes: 15 })
      if (offset % 3 === 0) add(offset, { title: `Practice quiz: ${name}`, subject: t.subject, kind: 'quiz', minutes: 15 })
      break
    }
  }
  tasks.push({ title: req.goal, subject: topics[0].subject, kind: 'deadline', date: req.examDate, time: '09:30', minutes: 0, done: false, remind: true })
  tasks.sort((a, b) => a.date.localeCompare(b.date) || a.time.localeCompare(b.time))

  const total = tasks.reduce((n, t) => n + t.minutes, 0)
  const weak = topics.filter((t) => accuracy(t.id) < 0.65).slice(0, 2)
  return {
    rationale: `${plural(tasks.length - 1, 'session')} over ${plural(horizon, 'day')}, ${formatMinutes(total)} in total. ${
      weak.length ? `It starts with ${weak.map((w) => w.name.toLowerCase()).join(' and ')} because your quiz accuracy is lowest there.` : 'Your topics are fairly even, so time is shared equally.'
    }`,
    tasks,
  }
}
