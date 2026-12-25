import type { ISODate } from '@/lib/date'

export const SUBJECTS = [
  'Machine Learning',
  'Deep Learning',
  'Python',
  'Data Structures',
  'Artificial Intelligence',
] as const
/** Curated subjects, plus whatever a student types for their own uploads. */
export type Subject = (typeof SUBJECTS)[number]

/* ---------- Auth ---------- */
export interface User {
  id: string
  name: string
  email: string
  level: string
  institution: string
  goal: string
}
export interface AuthSession {
  user: User
  accessToken: string
}
export interface SignInInput {
  email: string
  password: string
}
export interface SignUpInput extends SignInInput {
  name: string
}

/* ---------- Documents ---------- */
export type DocumentStatus = 'uploaded' | 'processing' | 'indexed' | 'failed'
export type FileType = 'pdf' | 'txt' | 'md'
export interface Passage {
  id: string
  page: number
  text: string
}
export interface Chapter {
  id: string
  title: string
  /** Links a sample chapter to the curated concept it teaches. */
  conceptId?: string
  passages: Passage[]
}
export interface StudyDocument {
  id: string
  name: string
  subject: string
  type: FileType
  sizeBytes: number
  pages: number
  uploadedAt: string
  status: DocumentStatus
  error?: string
  isSample: boolean
  chapters: Chapter[]
}

/* ---------- Tutor ---------- */
export type AnswerKind = 'explanation' | 'example' | 'takeaways' | 'definitions'
export interface AnswerSection {
  kind: AnswerKind
  markdown: string
}
export interface Citation {
  id: string
  documentId: string
  documentName: string
  page: number
  excerpt: string
}
export interface ChatMessage {
  id: string
  role: 'user' | 'assistant'
  createdAt: string
  /** User text, or the assistant's plain reply when there are no sections. */
  text: string
  sections: AnswerSection[]
  citations: Citation[]
  followUps: string[]
  feedback: 'up' | 'down' | null
  /** Which engine wrote this. The UI labels anything that is not `llm`. */
  engine: 'demo' | 'llm'
  stopped?: boolean
}
export interface Conversation {
  id: string
  title: string
  updatedAt: string
  documentIds: string[]
  messages: ChatMessage[]
}
export type ChatEvent =
  | { type: 'section'; kind: AnswerKind }
  | { type: 'token'; text: string }
  | { type: 'done'; message: ChatMessage }

/* ---------- Notes ---------- */
export type NoteKind = 'summary' | 'detailed' | 'definitions' | 'formulas' | 'concepts'
export interface Note {
  id: string
  documentId: string
  chapterId: string | null
  kind: NoteKind
  title: string
  markdown: string
  updatedAt: string
  engine: 'demo' | 'llm'
}

/* ---------- Quizzes ---------- */
export type Difficulty = 'easy' | 'medium' | 'hard'
export type QuestionType = 'mcq' | 'truefalse' | 'short' | 'blank'
export interface QuizQuestion {
  id: string
  type: QuestionType
  subject: string
  topic: string
  difficulty: Difficulty
  prompt: string
  options?: string[]
  /** Accepted answers. The first is the one shown to the student. */
  answers: string[]
  explanation: string
}
export interface QuizConfig {
  subject: string
  topic: string | 'all'
  difficulty: Difficulty | 'mixed'
  count: number
  types: QuestionType[]
  documentId?: string
}
export interface Quiz {
  id: string
  title: string
  config: QuizConfig
  questions: QuizQuestion[]
  createdAt: string
}
export interface QuizAttempt {
  id: string
  quizId: string
  title: string
  subject: string
  finishedAt: string
  seconds: number
  total: number
  correct: number
  byTopic: { topic: string; correct: number; total: number }[]
}

/* ---------- Planner ---------- */
export type TaskKind = 'study' | 'revision' | 'quiz' | 'deadline'
export interface StudyTask {
  id: string
  title: string
  subject: string
  kind: TaskKind
  date: ISODate
  time: string
  minutes: number
  done: boolean
  remind: boolean
}
export type TaskInput = Omit<StudyTask, 'id'>
export interface PlanRequest {
  goal: string
  examDate: ISODate
  minutesPerDay: number
  subjects: string[]
}
export interface PlanProposal {
  rationale: string
  tasks: TaskInput[]
}
export interface Flashcard {
  id: string
  subject: string
  topic: string
  front: string
  back: string
  /** SM-2 scheduling state */
  ease: number
  intervalDays: number
  reps: number
  due: ISODate
}
export type ReviewGrade = 'again' | 'hard' | 'good' | 'easy'

/* ---------- Analytics ---------- */
export interface StudySession {
  date: ISODate
  subject: string
  minutes: number
}
export interface TopicMastery {
  subject: string
  mastery: number
  /** Points gained or lost across the last four weeks. */
  change: number
  /** Expected mastery in four weeks at the current pace. */
  predicted: number
}
export interface KnowledgeGap {
  topic: string
  subject: string
  accuracy: number
  conceptId?: string
}
export interface AnalyticsReport {
  stats: {
    studyMinutes: number
    studyMinutesPrev: number
    topicsCompleted: number
    topicsTotal: number
    topicsThisWeek: number
    averageScore: number
    averageScorePrev: number
    streak: number
    bestStreak: number
  }
  week: { date: ISODate; minutes: number; previous: number }[]
  weeks: { start: ISODate; hours: number }[]
  heatmap: { date: ISODate; minutes: number }[]
  scores: { date: ISODate; score: number; title: string }[]
  mastery: TopicMastery[]
  gaps: KnowledgeGap[]
  forecast: { label: string; actual: number | null; predicted: number | null }[]
  consistency: number
  insights: { title: string; body: string; action: { label: string; to: string } }[]
  recent: { subject: string; topic: string; conceptId: string; progress: number }[]
}

/* ---------- Agent ---------- */
export type StepStatus = 'waiting' | 'running' | 'awaiting' | 'completed' | 'failed'
export interface AgentStep {
  id: string
  title: string
  description: string
  status: StepStatus
  detail?: string
  startedAt?: number
  finishedAt?: number
}
export interface AgentResult {
  summary: string
  weakTopics: { topic: string; subject: string; accuracy: number }[]
  sources: Citation[]
  quizId?: string
  quizTitle?: string
  plannedTasks: TaskInput[]
  planSaved: boolean
}
export interface AgentRun {
  id: string
  request: string
  createdAt: string
  status: 'running' | 'awaiting' | 'completed' | 'failed' | 'cancelled'
  steps: AgentStep[]
  result?: AgentResult
  error?: string
}

/* ---------- Settings & notifications ---------- */
export interface AppSettings {
  ai: {
    depth: 'concise' | 'balanced' | 'thorough'
    examples: boolean
    definitions: boolean
    citations: boolean
  }
  notifications: {
    studyReminders: boolean
    revisionDue: boolean
    weeklyReport: boolean
    productNews: boolean
    reminderTime: string
  }
  appearance: {
    textSize: 'small' | 'default' | 'large'
    reduceMotion: boolean
    scenes: 'live' | 'still'
    weekStart: 0 | 1
  }
  language: { answers: string; region: string }
}
export interface AppNotification {
  id: string
  title: string
  body: string
  createdAt: string
  read: boolean
  to: string
  kind: 'revision' | 'document' | 'quiz' | 'plan' | 'insight'
}
export interface SearchHit {
  id: string
  group: 'Pages' | 'Documents' | 'Concepts' | 'Conversations' | 'Tasks'
  title: string
  detail: string
  to: string
}
