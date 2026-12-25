import type { QuizConfig, QuizQuestion, StudyDocument } from '@/types'
import { QUESTION_BANK } from '../seed/questions'
import { keySentences, keywords } from './text'

export function shuffle<T>(items: T[], random = Math.random): T[] {
  const a = [...items]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

/** Fill-in-the-blank and true/false questions cut from the student's own text. */
export function questionsFromText(doc: StudyDocument, config: QuizConfig): QuizQuestion[] {
  const text = doc.chapters.flatMap((c) => c.passages.map((p) => p.text)).join(' ')
  const terms = keywords(text, 24)
  const out: QuizQuestion[] = []
  const used = new Set<string>()
  for (const s of keySentences(text, 60)) {
    const term = terms.find((t) => !used.has(`${t}|${s}`) && new RegExp(`\\b${t}\\b`, 'i').test(s) && [...used].filter((u) => u.startsWith(`${t}|`)).length < 2)
    if (!term) continue
    used.add(`${term}|${s}`)
    const chapter = doc.chapters.find((c) => c.passages.some((p) => p.text.includes(s.slice(0, 40))))?.title ?? doc.name
    const base = { subject: doc.subject, topic: chapter, difficulty: 'medium' as const, explanation: `From your document: “${s}”` }
    const gap = s.replace(new RegExp(`\\b${term}\\b`, 'i'), '____')
    const type = config.types[out.length % config.types.length]
    if (type === 'mcq') {
      const wrong = shuffle(terms.filter((t) => t !== term)).slice(0, 3)
      if (wrong.length === 3) {
        out.push({ ...base, id: `u${out.length}`, type, prompt: `Which word completes the sentence? ${gap}`, options: shuffle([term, ...wrong]), answers: [term] })
        continue
      }
    }
    if (type === 'truefalse') {
      const swap = out.length % 2 ? terms.find((t) => t !== term && !new RegExp(`\\b${t}\\b`, 'i').test(s)) : undefined
      out.push({ ...base, id: `u${out.length}`, type, prompt: swap ? s.replace(new RegExp(`\\b${term}\\b`, 'i'), swap) : s, options: ['True', 'False'], answers: [swap ? 'False' : 'True'] })
      continue
    }
    out.push({ ...base, id: `u${out.length}`, type: type === 'short' ? 'short' : 'blank', prompt: type === 'short' ? `Which word is missing? ${gap}` : gap, answers: [term] })
  }
  return out
}

export function poolFor(config: QuizConfig, documents: StudyDocument[] = []): QuizQuestion[] {
  const doc = config.documentId ? documents.find((d) => d.id === config.documentId) : undefined
  if (doc) {
    const ids = new Set(doc.chapters.map((c) => c.conceptId))
    const curated = QUESTION_BANK.filter((q) => ids.has(q.conceptId) && config.types.includes(q.type))
    return curated.length ? curated.filter((q) => config.difficulty === 'mixed' || q.difficulty === config.difficulty) : questionsFromText(doc, config)
  }
  return QUESTION_BANK.filter(
    (q) =>
      q.subject === config.subject &&
      (config.topic === 'all' || q.topic === config.topic) &&
      (config.difficulty === 'mixed' || q.difficulty === config.difficulty) &&
      config.types.includes(q.type),
  )
}
