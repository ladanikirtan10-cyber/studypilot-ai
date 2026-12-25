import { today } from '@/lib/date'
import { uid } from '@/lib/format'
import type { Flashcard, PlanProposal, PlanRequest, ReviewGrade, StudyTask, TaskInput } from '@/types'
import { ApiError, request } from './apiClient'
import { pick } from './config'
import { db, save } from './mock/db'
import { buildPlan } from './mock/engine/plan'
import { schedule } from '@/lib/srs'
import { wait } from './mock/latency'

export interface PlannerService {
  tasks(): Promise<StudyTask[]>
  create(input: TaskInput): Promise<StudyTask>
  createMany(input: TaskInput[]): Promise<StudyTask[]>
  update(id: string, patch: Partial<TaskInput>): Promise<StudyTask>
  remove(id: string): Promise<void>
  /** Drafts a plan. Nothing is saved until the student accepts it. */
  propose(req: PlanRequest): Promise<PlanProposal>
  cards(): Promise<Flashcard[]>
  review(id: string, grade: ReviewGrade): Promise<Flashcard>
}

const live: PlannerService = {
  tasks: () => request('/planner/tasks'),
  create: (body) => request('/planner/tasks', { method: 'POST', body }),
  createMany: (tasks) => request('/planner/tasks/bulk', { method: 'POST', body: { tasks } }),
  update: (id, body) => request(`/planner/tasks/${id}`, { method: 'PATCH', body }),
  remove: (id) => request(`/planner/tasks/${id}`, { method: 'DELETE' }),
  propose: (body) => request('/planner/propose', { method: 'POST', body }),
  cards: () => request('/planner/cards'),
  review: (id, grade) => request(`/planner/cards/${id}/review`, { method: 'POST', body: { grade } }),
}

const mock: PlannerService = {
  async tasks() {
    await wait(150)
    return structuredClone(db().tasks).sort((a, b) => a.date.localeCompare(b.date) || a.time.localeCompare(b.time))
  },
  create: async (input) => (await mock.createMany([input]))[0],
  async createMany(input) {
    await wait(180)
    const made = input.map((t) => ({ ...t, id: uid('task') }))
    db().tasks.push(...made)
    save()
    return structuredClone(made)
  },
  async update(id, patch) {
    const t = db().tasks.find((x) => x.id === id)
    if (!t) throw new ApiError('This task no longer exists.', 404)
    // Finishing a session counts toward study time, and reopening takes it back.
    if (patch.done !== undefined && patch.done !== t.done && t.kind !== 'deadline') {
      const row = db().sessions.find((s) => s.date === today() && s.subject === t.subject)
      const delta = patch.done ? t.minutes : -t.minutes
      if (row) row.minutes = Math.max(0, row.minutes + delta)
      else if (delta > 0) db().sessions.push({ date: today(), subject: t.subject, minutes: delta })
    }
    Object.assign(t, patch)
    save()
    return structuredClone(t)
  },
  async remove(id) {
    db().tasks = db().tasks.filter((t) => t.id !== id)
    save()
  },
  async propose(req) {
    await wait(800)
    return buildPlan(req, db().tally)
  },
  async cards() {
    await wait(120)
    return structuredClone(db().cards)
  },
  async review(id, grade) {
    const i = db().cards.findIndex((c) => c.id === id)
    if (i < 0) throw new ApiError('This card no longer exists.', 404)
    db().cards[i] = schedule(db().cards[i], grade)
    save()
    return structuredClone(db().cards[i])
  },
}

export const plannerService = pick(live, mock)
