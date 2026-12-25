import type { AgentRun, AppNotification, AppSettings, Conversation, Flashcard, Note, Quiz, QuizAttempt, StudyDocument, StudySession, StudyTask } from '@/types'
import { uid } from '@/lib/format'
import { DEFAULT_SETTINGS, seedAttempts, seedConversations, seedFlashcards, seedNotifications, seedSessions, seedTally, seedTasks, type Tally } from './seed/activity'
import { seedDocuments } from './seed/library'

/** The demo "server": one JSON record kept in this browser's localStorage. */
export interface DemoData {
  documents: StudyDocument[]
  conversations: Conversation[]
  notes: Note[]
  quizzes: Quiz[]
  attempts: QuizAttempt[]
  tasks: StudyTask[]
  cards: Flashcard[]
  sessions: StudySession[]
  tally: Tally
  notifications: AppNotification[]
  runs: AgentRun[]
  settings: AppSettings
}

const KEY = 'studypilot.demo.v1'

const seeded = (): DemoData => ({
  documents: seedDocuments(),
  conversations: seedConversations(),
  notes: [],
  quizzes: [],
  attempts: seedAttempts(),
  tasks: seedTasks(),
  cards: seedFlashcards(),
  sessions: seedSessions(),
  tally: seedTally(),
  notifications: seedNotifications(),
  runs: [],
  settings: structuredClone(DEFAULT_SETTINGS),
})

const empty = (settings: AppSettings): DemoData => ({
  documents: [], conversations: [], notes: [], quizzes: [], attempts: [], tasks: [], cards: [], sessions: [], tally: {}, notifications: [], runs: [], settings,
})

let data: DemoData | null = null

export function db(): DemoData {
  if (data) return data
  try {
    const raw = localStorage.getItem(KEY)
    data = raw ? { ...seeded(), ...JSON.parse(raw) } : seeded()
  } catch {
    data = seeded()
  }
  // A reload interrupts in-browser processing, so say so rather than hang.
  for (const d of data!.documents)
    if (d.status === 'processing' || d.status === 'uploaded') {
      d.status = 'failed'
      d.error = 'Processing stopped when the page closed. Upload the file again.'
    }
  for (const r of data!.runs) if (r.status === 'running') r.status = 'cancelled'
  return data!
}

/** Returns false when the browser has no room left. */
export function save(): boolean {
  try {
    localStorage.setItem(KEY, JSON.stringify(db()))
    return true
  } catch {
    return false
  }
}

export function resetDemo() {
  data = seeded()
  save()
}
export function clearDemo() {
  data = empty(db().settings)
  save()
}
export function wipeDemo() {
  data = null
  localStorage.removeItem(KEY)
}

export function notify(n: Pick<AppNotification, 'kind' | 'title' | 'body' | 'to'>) {
  db().notifications.unshift({ ...n, id: uid('ntf'), createdAt: new Date().toISOString(), read: false })
  db().notifications.splice(30)
}
