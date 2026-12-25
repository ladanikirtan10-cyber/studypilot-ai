import { addDays, daysBetween, fmt, today, type ISODate } from '@/lib/date'
import { plural, uid } from '@/lib/format'
import { type AgentRun, type AgentStep, SUBJECTS } from '@/types'
import { ApiError, request, streamEvents } from './apiClient'
import { pick } from './config'
import { db, notify, save } from './mock/db'
import { buildPlan } from './mock/engine/plan'
import { retrieve, toCitation } from './mock/engine/retrieval'
import { matchConcept } from './mock/engine/tutor'
import { wait } from './mock/latency'
import { CONCEPTS } from './mock/seed/concepts'
import { plannerService } from './plannerService'
import { quizService } from './quizService'

export interface AgentService {
  history(): Promise<AgentRun[]>
  /** Yields a snapshot after every change. Stops at `awaiting` for approval. */
  run(text: string, signal: AbortSignal): AsyncGenerator<AgentRun>
  /** Continues a run that is waiting on the student's decision. */
  decide(id: string, approve: boolean, signal: AbortSignal): AsyncGenerator<AgentRun>
  cancel(id: string): Promise<void>
}

const live: AgentService = {
  history: () => request('/agent/runs'),
  run: (text, signal) => streamEvents('/agent/runs', { method: 'POST', body: { request: text }, signal }),
  decide: (id, approve, signal) => streamEvents(`/agent/runs/${id}/decision`, { method: 'POST', body: { approve }, signal }),
  cancel: (id) => request(`/agent/runs/${id}/cancel`, { method: 'POST' }),
}

export const AGENT_STEPS: Pick<AgentStep, 'id' | 'title' | 'description'>[] = [
  { id: 'understand', title: 'Understand the request', description: 'Work out the subject, the goal and the date.' },
  { id: 'search', title: 'Search study documents', description: 'Find passages in your library that cover it.' },
  { id: 'mastery', title: 'Analyze topic mastery', description: 'Read your quiz accuracy for each topic.' },
  { id: 'weak', title: 'Identify weak concepts', description: 'Pick out what will cost the most marks.' },
  { id: 'quiz', title: 'Generate a practice quiz', description: 'Build questions around the weak concepts.' },
  { id: 'plan', title: 'Create a study plan', description: 'Schedule sessions up to the exam.' },
  { id: 'result', title: 'Present the result', description: 'Bring everything together.' },
]

const DAYS = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday']

/** Reads a subject and an exam date out of plain language. */
export function parseRequest(text: string, deadlines: { title: string; subject: string; date: ISODate }[] = []) {
  const q = text.toLowerCase()
  const initials: Record<string, RegExp> = {
    'Machine Learning': /\bml\b/, 'Deep Learning': /\bdl\b/, 'Artificial Intelligence': /\bai\b/, 'Data Structures': /\bdsa?\b|algorithm/, Python: /python/,
  }
  const subject = SUBJECTS.find((s) => q.includes(s.toLowerCase())) ?? SUBJECTS.find((s) => initials[s].test(q)) ?? matchConcept(q)?.subject ?? null
  let days: number | null = null
  const n = q.match(/\bin (\d{1,2}|a|one|two|three|four) (day|week)s?\b/)
  if (n) days = ({ a: 1, one: 1, two: 2, three: 3, four: 4 }[n[1]] ?? Number(n[1])) * (n[2] === 'week' ? 7 : 1)
  else if (/\btomorrow\b/.test(q)) days = 1
  else if (/\bnext week\b/.test(q)) days = 7
  else {
    const d = DAYS.findIndex((x) => new RegExp(`\\b${x}\\b`).test(q))
    if (d >= 0) days = ((d - new Date().getDay() + 7) % 7) || 7
  }
  const known = subject ? deadlines.filter((t) => t.subject === subject && t.date > today()).sort((a, b) => a.date.localeCompare(b.date))[0] : undefined
  const examDate = days ? addDays(today(), days) : (known?.date ?? addDays(today(), 14))
  return { subject, examDate, dateSource: days ? ('request' as const) : known ? ('planner' as const) : ('assumed' as const) }
}

const store = (run: AgentRun) => {
  const runs = db().runs
  const i = runs.findIndex((r) => r.id === run.id)
  if (i >= 0) runs[i] = structuredClone(run)
  else runs.unshift(structuredClone(run))
  runs.splice(12)
  save()
}

const mock: AgentService = {
  async history() {
    await wait(120)
    return structuredClone(db().runs)
  },
  async *run(text, signal) {
    const run: AgentRun = { id: uid('run'), request: text, createdAt: new Date().toISOString(), status: 'running', steps: AGENT_STEPS.map((s) => ({ ...s, status: 'waiting' })) }
    const snap = () => structuredClone(run)
    const step = (id: string) => run.steps.find((s) => s.id === id)!
    const begin = (id: string) => Object.assign(step(id), { status: 'running', startedAt: Date.now() })
    const finish = (id: string, detail: string) => Object.assign(step(id), { status: 'completed', finishedAt: Date.now(), detail })
    const fail = (id: string, detail: string) => {
      Object.assign(step(id), { status: 'failed', finishedAt: Date.now(), detail })
      Object.assign(run, { status: 'failed', error: detail })
      store(run)
      return snap()
    }
    store(run)
    try {
      begin('understand')
      yield snap()
      await wait(900, signal)
      const { subject, examDate, dateSource } = parseRequest(text, db().tasks.filter((t) => t.kind === 'deadline'))
      if (!subject) return yield fail('understand', `No subject was recognized. Name one, such as ${SUBJECTS.slice(0, 3).join(', ')}.`)
      const when = fmt(examDate, { weekday: 'long', month: 'long', day: 'numeric' })
      finish('understand', `Subject: ${subject}. Exam date: ${when}${{ request: '', planner: ', from your planner', assumed: ', assumed because none was given' }[dateSource]}.`)

      begin('search')
      yield snap()
      await wait(1000, signal)
      const subjectDocs = db().documents.filter((d) => d.status === 'indexed' && d.subject === subject)
      if (!subjectDocs.length) return yield fail('search', `No indexed ${subject} documents. Upload one in My Library, then run this again.`)
      const topics = CONCEPTS.filter((c) => c.subject === subject)
      const passages = subjectDocs.reduce((n, d) => n + d.chapters.reduce((m, c) => m + c.passages.length, 0), 0)
      finish('search', `Read ${plural(passages, 'passage')} in ${plural(subjectDocs.length, 'document')}.`)

      begin('mastery')
      yield snap()
      await wait(900, signal)
      const rows = topics
        .map((c) => ({ c, t: db().tally[c.id] }))
        .map(({ c, t }) => ({ topic: c.name, subject: c.subject as string, accuracy: t?.total ? Math.round((t.correct / t.total) * 100) : 0 }))
        .sort((a, b) => a.accuracy - b.accuracy)
      finish('mastery', `Average accuracy is ${Math.round(rows.reduce((n, r) => n + r.accuracy, 0) / rows.length)}% across ${plural(rows.length, 'topic')}.`)

      begin('weak')
      yield snap()
      await wait(800, signal)
      const weak = rows.slice(0, 2)
      finish('weak', weak.map((w) => `${w.topic} (${w.accuracy}%)`).join(' and '))

      begin('quiz')
      yield snap()
      const [quiz] = await Promise.all([
        quizService.generate({ subject, topic: 'all', difficulty: 'mixed', count: 8, types: ['mcq', 'truefalse', 'blank', 'short'] }),
        wait(900, signal),
      ])
      finish('quiz', `${plural(quiz.questions.length, 'question')} ready.`)

      begin('plan')
      yield snap()
      await wait(1000, signal)
      const plan = buildPlan({ goal: `${subject} examination`, examDate, minutesPerDay: 60, subjects: [subject] }, db().tally)
      const hasDeadline = db().tasks.some((t) => t.kind === 'deadline' && t.subject === subject && t.date === examDate)
      const tasks = hasDeadline ? plan.tasks.filter((t) => t.kind !== 'deadline') : plan.tasks
      run.result = {
        summary: `You have ${plural(daysBetween(today(), examDate), 'day')} until ${when}. ${plan.rationale}`,
        weakTopics: weak,
        sources: weak.flatMap((w) => retrieve(w.topic, subjectDocs, [], 1).map(toCitation)),
        quizId: quiz.id, quizTitle: quiz.title, plannedTasks: tasks, planSaved: false,
      }
      Object.assign(step('plan'), { status: 'awaiting', detail: `Drafted ${plural(tasks.length, 'entry', 'entries')}. Waiting for your approval before changing your planner.` })
      run.status = 'awaiting'
      store(run)
      yield snap()
    } catch (e) {
      if (!(e instanceof DOMException && e.name === 'AbortError')) {
        const active = run.steps.find((s) => s.status === 'running')
        return yield fail(active?.id ?? 'result', e instanceof Error ? e.message : 'The run stopped unexpectedly.')
      }
      const active = run.steps.find((s) => s.status === 'running')
      if (active) Object.assign(active, { status: 'waiting', startedAt: undefined })
      run.status = 'cancelled'
      store(run)
      yield snap()
    }
  },
  async *decide(id, approve, signal) {
    const run = structuredClone(db().runs.find((r) => r.id === id))
    if (!run?.result || run.status !== 'awaiting') throw new ApiError('This run is no longer waiting for a decision.', 409)
    const step = (s: string) => run.steps.find((x) => x.id === s)!
    run.status = 'running'
    if (approve) await plannerService.createMany(run.result.plannedTasks)
    run.result.planSaved = approve
    Object.assign(step('plan'), { status: 'completed', finishedAt: Date.now(), detail: approve ? `Added ${plural(run.result.plannedTasks.length, 'entry', 'entries')} to your planner.` : 'Kept as a draft. Your planner was not changed.' })
    Object.assign(step('result'), { status: 'running', startedAt: Date.now() })
    store(run)
    yield structuredClone(run)
    await wait(800, signal).catch(() => undefined)
    Object.assign(step('result'), { status: 'completed', finishedAt: Date.now(), detail: 'Quiz, sources and plan are ready.' })
    run.status = 'completed'
    store(run)
    notify({ kind: 'plan', title: 'Your exam preparation is ready', body: run.request, to: '/app/agent' })
    save()
    yield structuredClone(run)
  },
  async cancel(id) {
    const r = db().runs.find((x) => x.id === id)
    if (r) r.status = 'cancelled'
    save()
  },
}

export const agentService = pick(live, mock)
