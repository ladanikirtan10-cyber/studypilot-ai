import { addDays, fromISO, today } from '@/lib/date'
import type { AppNotification, AppSettings, Conversation, Flashcard, QuizAttempt, StudySession, StudyTask } from '@/types'
import { SUBJECTS } from '@/types'
import { CONCEPTS } from './concepts'

/** Seeded generator, so the sample history is the same on every device. */
function rng(seed: number) {
  let s = seed
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296
    return s / 4294967296
  }
}

export function seedSessions(): StudySession[] {
  const r = rng(42)
  const t = today()
  const out: StudySession[] = []
  for (let i = 125; i >= 0; i--) {
    const date = addDays(t, -i)
    const weekend = [0, 6].includes(fromISO(date).getDay())
    // The last twelve days are unbroken so the sample streak is meaningful.
    const studied = i < 12 || r() < (weekend ? 0.55 : 0.82)
    if (!studied) continue
    const base = 34 + (125 - i) * 0.28 + (weekend ? -8 : 6)
    const total = i === 0 ? 35 : Math.round((base + r() * 48) / 5) * 5
    const first = SUBJECTS[Math.floor(r() * SUBJECTS.length)]
    const second = SUBJECTS[Math.floor(r() * SUBJECTS.length)]
    const split = total > 60 ? 0.6 : 1
    out.push({ date, subject: first, minutes: Math.round(total * split) })
    if (split < 1) out.push({ date, subject: second, minutes: Math.round(total * (1 - split)) })
  }
  return out
}

/** Running tally of answers per concept. Quizzes add to it. */
export type Tally = Record<string, { correct: number; total: number; earlier: number }>
const TALLY: Record<string, [correct: number, total: number, accuracyFourWeeksAgo: number]> = {
  'bias-variance': [17, 21, 72], 'gradient-descent': [14, 19, 66], regularization: [10, 17, 52], 'decision-trees': [16, 20, 74], 'model-evaluation': [15, 19, 76],
  'neural-networks': [12, 19, 50], backpropagation: [6, 17, 31], cnn: [8, 16, 42], attention: [5, 14, 30],
  comprehensions: [19, 20, 90], generators: [16, 19, 80], decorators: [13, 17, 71],
  'hash-tables': [17, 20, 79], trees: [13, 19, 64], graphs: [11, 18, 57], 'big-o': [14, 20, 73],
  search: [12, 17, 66], bayes: [9, 17, 44], 'knowledge-graphs': [11, 16, 60],
}
export const seedTally = (): Tally =>
  Object.fromEntries(Object.entries(TALLY).map(([k, [correct, total, earlier]]) => [k, { correct, total, earlier }]))

export function seedAttempts(): QuizAttempt[] {
  const rows: [number, string, string, number, number, number][] = [
    [40, 'Machine Learning', 'Bias and variance', 6, 10, 540],
    [35, 'Python', 'Generators', 8, 10, 410],
    [30, 'Data Structures', 'Binary search trees', 6, 10, 505],
    [26, 'Deep Learning', 'Neural networks', 5, 10, 610],
    [21, 'Artificial Intelligence', 'Heuristic search', 7, 10, 480],
    [17, 'Machine Learning', 'Gradient descent', 7, 10, 520],
    [12, 'Data Structures', 'Hash tables', 9, 10, 390],
    [8, 'Deep Learning', 'Backpropagation', 5, 10, 640],
    [5, 'Python', 'List comprehensions', 9, 10, 335],
    [2, 'Machine Learning', 'Model evaluation', 8, 10, 455],
  ]
  return rows.map(([ago, subject, topic, correct, total, seconds], i) => ({
    id: `attempt_seed_${i}`,
    quizId: 'sample',
    title: `${topic} practice`,
    subject,
    finishedAt: `${addDays(today(), -ago)}T18:00:00`,
    seconds,
    total,
    correct,
    byTopic: [{ topic, correct, total }],
  }))
}

export function seedTasks(): StudyTask[] {
  const t = today()
  const rows: [number, string, string, string, StudyTask['kind'], number, boolean][] = [
    [-2, '17:00', 'Read chapter 4, decision trees', 'Machine Learning', 'study', 45, true],
    [-1, '16:30', 'Graph traversal exercises', 'Data Structures', 'study', 40, true],
    [-1, '20:00', 'Review flashcards', 'Python', 'revision', 15, true],
    [0, '09:00', 'Review yesterday’s flashcards', 'Data Structures', 'revision', 15, true],
    [0, '16:00', 'Backpropagation, worked examples', 'Deep Learning', 'study', 45, false],
    [0, '18:30', 'Practice quiz on neural networks', 'Deep Learning', 'quiz', 20, false],
    [0, '20:00', 'Skim the attention chapter', 'Deep Learning', 'study', 25, false],
    [1, '17:00', 'Regularization: L1 and L2', 'Machine Learning', 'study', 40, false],
    [2, '16:30', 'Bayes’ rule problems', 'Artificial Intelligence', 'study', 45, false],
    [3, '18:00', 'Revise backpropagation', 'Deep Learning', 'revision', 25, false],
    [4, '17:00', 'Mixed Machine Learning quiz', 'Machine Learning', 'quiz', 30, false],
    [6, '10:00', 'Python assignment due', 'Python', 'deadline', 0, false],
    [9, '17:00', 'Revise model evaluation', 'Machine Learning', 'revision', 30, false],
    [14, '09:30', 'Machine Learning examination', 'Machine Learning', 'deadline', 120, false],
    [23, '14:00', 'Data Structures midterm', 'Data Structures', 'deadline', 90, false],
  ]
  return rows.map(([d, time, title, subject, kind, minutes, done], i) => ({ id: `task_seed_${i}`, title, subject, kind, date: addDays(t, d), time, minutes, done, remind: kind !== 'study' }))
}

export function seedFlashcards(): Flashcard[] {
  const t = today()
  return CONCEPTS.flatMap((c, i) => {
    const [term, meaning] = c.terms[i % c.terms.length]
    const weak = TALLY[c.id][0] / TALLY[c.id][1] < 0.7
    const base = { subject: c.subject, topic: c.name }
    return [
      { ...base, id: `card_${c.id}_def`, front: `What is ${c.name.toLowerCase().replace('bayesian', 'Bayesian').replace('rag', 'RAG')}?`, back: c.definition, ease: weak ? 2.1 : 2.5, intervalDays: weak ? 1 : 6, reps: weak ? 1 : 3, due: addDays(t, weak ? 0 : 1 + (i % 6)) },
      { ...base, id: `card_${c.id}_term`, front: `Define: ${term}`, back: meaning, ease: 2.5, intervalDays: 0, reps: 0, due: addDays(t, i % 4 === 0 ? 0 : 1 + (i % 9)) },
    ]
  })
}

export const seedNotifications = (): AppNotification[] => {
  const ago = (h: number) => new Date(Date.now() - h * 3_600_000).toISOString()
  return [
    { id: 'n1', kind: 'revision', title: 'Flashcards are due', body: 'A quick review keeps today’s streak going.', createdAt: ago(1), read: false, to: '/app/planner?review=1' },
    { id: 'n2', kind: 'insight', title: 'Backpropagation needs attention', body: 'It has your second-lowest quiz accuracy.', createdAt: ago(5), read: false, to: '/app/analytics' },
    { id: 'n3', kind: 'document', title: 'Reading pack indexed', body: 'Artificial Intelligence Reading Pack.pdf is ready to use.', createdAt: ago(50), read: true, to: '/app/library' },
  ]
}

export const seedConversations = (): Conversation[] => []

export const DEFAULT_SETTINGS: AppSettings = {
  ai: { depth: 'balanced', examples: true, definitions: true, citations: true },
  notifications: { studyReminders: true, revisionDue: true, weeklyReport: true, productNews: false, reminderTime: '08:00' },
  appearance: { textSize: 'default', reduceMotion: false, scenes: 'live', weekStart: 1 },
  language: { answers: 'en', region: 'auto' },
}
