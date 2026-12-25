import { today } from '@/lib/date'
import { plural, uid } from '@/lib/format'
import { isCorrect } from '@/lib/grading'
import type { Quiz, QuizAttempt, QuizConfig } from '@/types'
import { SUBJECTS } from '@/types'
import { ApiError, request } from './apiClient'
import { pick } from './config'
import { db, notify, save } from './mock/db'
import { poolFor, shuffle } from './mock/engine/quiz'
import { wait } from './mock/latency'
import { CONCEPTS } from './mock/seed/concepts'

export interface SubmitInput {
  quizId: string
  answers: Record<string, string>
  seconds: number
}
export interface QuizService {
  topics(): Promise<{ subject: string; topics: string[] }[]>
  /** How many questions match, so the form can say so before generating. */
  available(config: QuizConfig): Promise<number>
  generate(config: QuizConfig): Promise<Quiz>
  get(id: string): Promise<Quiz>
  submit(input: SubmitInput): Promise<QuizAttempt>
  history(): Promise<QuizAttempt[]>
}

const live: QuizService = {
  topics: () => request('/quizzes/topics'),
  available: async (body) => (await request<{ count: number }>('/quizzes/available', { method: 'POST', body })).count,
  generate: (body) => request('/quizzes', { method: 'POST', body }),
  get: (id) => request(`/quizzes/${id}`),
  submit: ({ quizId, ...body }) => request(`/quizzes/${quizId}/attempts`, { method: 'POST', body }),
  history: () => request('/quizzes/attempts'),
}

const mock: QuizService = {
  topics: async () => SUBJECTS.map((subject) => ({ subject, topics: CONCEPTS.filter((c) => c.subject === subject).map((c) => c.name) })),
  available: async (config) => (config.types.length ? poolFor(config, db().documents).length : 0),
  async generate(config) {
    await wait(700)
    const pool = poolFor(config, db().documents)
    if (!pool.length) throw new ApiError('No questions match those choices. Try mixed difficulty or add a question type.', 422)
    const questions = shuffle(pool)
      .slice(0, config.count)
      .map((q) => (q.type === 'mcq' && q.options ? { ...q, options: shuffle(q.options) } : q))
    const doc = db().documents.find((d) => d.id === config.documentId)
    const quiz: Quiz = {
      id: uid('quiz'),
      title: doc ? doc.name.replace(/\.\w+$/, '') : config.topic === 'all' ? `${config.subject} mixed practice` : config.topic,
      config, questions, createdAt: new Date().toISOString(),
    }
    db().quizzes.unshift(quiz)
    db().quizzes.splice(20)
    save()
    return structuredClone(quiz)
  },
  async get(id) {
    await wait(120)
    const q = db().quizzes.find((x) => x.id === id)
    if (!q) throw new ApiError('This quiz is no longer available. Generate a new one.', 404)
    return structuredClone(q)
  },
  async submit({ quizId, answers, seconds }) {
    await wait(350)
    const quiz = await mock.get(quizId)
    const topics = new Map<string, { topic: string; correct: number; total: number }>()
    const d = db()
    for (const q of quiz.questions) {
      const ok = isCorrect(q, answers[q.id])
      const row = topics.get(q.topic) ?? { topic: q.topic, correct: 0, total: 0 }
      row.total++
      row.correct += Number(ok)
      topics.set(q.topic, row)
      const c = CONCEPTS.find((x) => x.name === q.topic)
      if (c) {
        d.tally[c.id] ??= { correct: 0, total: 0, earlier: 0 }
        d.tally[c.id].total++
        d.tally[c.id].correct += Number(ok)
      }
    }
    const byTopic = [...topics.values()]
    const attempt: QuizAttempt = {
      id: uid('attempt'), quizId, title: quiz.title, subject: quiz.config.subject, finishedAt: new Date().toISOString(), seconds,
      total: quiz.questions.length, correct: byTopic.reduce((n, t) => n + t.correct, 0), byTopic,
    }
    d.attempts.push(attempt)
    d.sessions.push({ date: today(), subject: quiz.config.subject, minutes: Math.max(1, Math.round(seconds / 60)) })
    notify({ kind: 'quiz', title: 'Quiz finished', body: `${quiz.title}: ${attempt.correct} of ${plural(attempt.total, 'question')} correct.`, to: '/app/analytics' })
    save()
    return structuredClone(attempt)
  },
  async history() {
    await wait(120)
    return structuredClone(db().attempts).sort((a, b) => b.finishedAt.localeCompare(a.finishedAt))
  },
}

export const quizService = pick(live, mock)
