import { describe, expect, it } from 'vitest'
import { addDays, today } from '@/lib/date'
import type { StudyDocument } from '@/types'
import { DEFAULT_SETTINGS, seedAttempts, seedSessions, seedTally } from '../seed/activity'
import { CONCEPTS, conceptById } from '../seed/concepts'
import { seedDocuments } from '../seed/library'
import { QUESTION_BANK } from '../seed/questions'
import { buildReport, streaks } from './analytics'
import { buildNotes } from './notes'
import { chunk, fileTypeOf, parseFile, toChapters } from './parseFile'
import { buildPlan } from './plan'
import { poolFor } from './quiz'
import { retrieve } from './retrieval'
import { answer, matchConcept } from './tutor'

const docs = seedDocuments()
const ctx = { documents: docs, documentIds: [] as string[], history: [], settings: DEFAULT_SETTINGS.ai, weakest: () => conceptById.get('backpropagation')! }

describe('seed data', () => {
  it('only links to concepts that exist', () => {
    for (const c of CONCEPTS) for (const r of c.related) expect(conceptById.has(r), `${c.id} -> ${r}`).toBe(true)
    for (const q of QUESTION_BANK) expect(conceptById.has(q.conceptId), q.id).toBe(true)
  })
  it('gives every choice question an answer that is one of its options', () => {
    for (const q of QUESTION_BANK) {
      expect(q.answers.length, q.prompt).toBeGreaterThan(0)
      expect(q.explanation, q.prompt).toBeTruthy()
      if (q.type === 'mcq' || q.type === 'truefalse') expect(q.options, q.prompt).toContain(q.answers[0])
    }
  })
})

describe('file parsing', () => {
  it('accepts only supported types', () => {
    expect([fileTypeOf('a.PDF'), fileTypeOf('b.txt'), fileTypeOf('c.markdown'), fileTypeOf('d.exe'), fileTypeOf('noext')]).toEqual(['pdf', 'txt', 'md', null, null])
  })
  it('splits chapters on headings and keeps text before the first one', () => {
    const c = toChapters(['Opening words here.\n# Loss\nLoss measures error.\n\nChapter 2: Descent\nStep downhill.\n2.1 Learning rate\nThe step size.'], 'd')
    expect(c.map((x) => x.title)).toEqual(['Introduction', 'Loss', 'Chapter 2: Descent', '2.1 Learning rate'])
  })
  it('does not mistake a sentence that starts with a number for a heading', () => {
    expect(toChapters(['12 people came to the meeting\nand stayed until noon.'], 'd').map((c) => c.title)).toEqual(['Full text'])
  })
  it('groups long unstructured documents by page', () => {
    const c = toChapters(Array.from({ length: 20 }, (_, i) => `Text on page ${i + 1} about something.`), 'd')
    expect(c[0].title).toBe('Pages 1 to 3')
    expect(c.flatMap((x) => x.passages)).toHaveLength(20)
  })
  it('keeps passages small and their ids unique', () => {
    const p = chunk('A sentence about gradients. '.repeat(120), 1, 'x')
    expect(Math.max(...p.map((x) => x.text.length))).toBeLessThan(700)
    expect(new Set(p.map((x) => x.id)).size).toBe(p.length)
  })
  it('reads a Markdown file and rejects an empty one', async () => {
    const ok = await parseFile(new File(['# Cells\nMitochondria make energy.'], 'bio.md'), 'd')
    expect(ok).toMatchObject({ pages: 1, chapters: [{ title: 'Cells' }] })
    await expect(parseFile(new File(['  \n '], 'blank.txt'), 'd')).rejects.toThrow('no text')
  })
})

describe('retrieval', () => {
  it('finds the page about the question', () => {
    const [hit] = retrieve('chain rule backward pass gradient', docs)
    expect(hit.chapter.title).toBe('Backpropagation')
  })
  it('stays inside the selected documents and skips unindexed ones', () => {
    const python = docs.find((d) => d.subject === 'Python')!
    expect(retrieve('gradient descent learning rate', docs, [python.id]).every((h) => h.document.id === python.id)).toBe(true)
    expect(retrieve('gradient', docs.map((d) => ({ ...d, status: 'processing' as const })))).toEqual([])
  })
})

describe('tutor', () => {
  it('matches concepts by whole words, longest alias first', () => {
    expect(matchConcept('explain backpropagation')?.id).toBe('backpropagation')
    expect(matchConcept('what is bias variance?')?.id).toBe('bias-variance')
    expect(matchConcept('tell me about cooking pasta')).toBeNull()
  })
  it('separates explanation, example, takeaways and definitions, with citations', () => {
    const a = answer('Explain gradient descent', ctx)
    expect(a.sections.map((s) => s.kind)).toEqual(['explanation', 'example', 'takeaways', 'definitions'])
    expect(a.citations.length).toBeGreaterThan(0)
  })
  it('follows the AI preferences', () => {
    const a = answer('Explain gradient descent', { ...ctx, settings: { ...ctx.settings, examples: false, definitions: false, citations: false } })
    expect(a.sections.map((s) => s.kind)).toEqual(['explanation', 'takeaways'])
    expect(a.citations).toEqual([])
  })
  it('says so when it has nothing on a topic', () => {
    const a = answer('How do I bake sourdough bread?', ctx)
    expect(a.sections).toEqual([])
    expect(a.text).toContain('could not find')
  })
  it('answers from an uploaded document when one is selected', async () => {
    const parsed = await parseFile(new File(['# Mitochondria\nMitochondria produce ATP through cellular respiration in eukaryotic cells.'], 'bio.md'), 'up')
    const upload: StudyDocument = { id: 'up', name: 'bio.md', subject: 'Biology', type: 'md', sizeBytes: 90, uploadedAt: new Date().toISOString(), status: 'indexed', isSample: false, ...parsed }
    const a = answer('What do mitochondria produce?', { ...ctx, documents: [...docs, upload], documentIds: ['up'] })
    expect(a.sections[0].markdown).toContain('ATP')
    expect(a.citations[0].documentId).toBe('up')
  })
})

describe('notes and quizzes', () => {
  it('writes every kind of note for a sample document', () => {
    const dl = docs.find((d) => d.subject === 'Deep Learning')!
    for (const kind of ['summary', 'detailed', 'definitions', 'formulas', 'concepts'] as const) expect(buildNotes(dl, null, kind)?.markdown.length, kind).toBeGreaterThan(40)
  })
  it('only offers questions that match the chosen type, difficulty and subject', () => {
    const pool = poolFor({ subject: 'Machine Learning', topic: 'all', difficulty: 'easy', count: 10, types: ['truefalse'] })
    expect(pool.length).toBeGreaterThan(0)
    for (const q of pool) expect([q.type, q.difficulty, q.subject]).toEqual(['truefalse', 'easy', 'Machine Learning'])
  })
})

describe('study plan', () => {
  const req = { goal: 'ML exam', examDate: addDays(today(), 14), minutesPerDay: 45, subjects: ['Machine Learning'] }
  const plan = buildPlan(req, seedTally())
  it('stays inside the dates and the daily limit', () => {
    const perDay = new Map<string, number>()
    for (const t of plan.tasks) {
      expect(t.date >= today() && t.date <= req.examDate).toBe(true)
      perDay.set(t.date, (perDay.get(t.date) ?? 0) + t.minutes)
    }
    expect(Math.max(...perDay.values())).toBeLessThanOrEqual(req.minutesPerDay + 5)
  })
  it('ends with the exam and starts with the weakest topic', () => {
    expect(plan.tasks.at(-1)).toMatchObject({ kind: 'deadline', date: req.examDate })
    const tally = { ...seedTally(), 'decision-trees': { correct: 1, total: 10, earlier: 10 } }
    expect(buildPlan(req, tally).tasks[0].title).toBe('Study decision trees')
  })
  it('works for an exam tomorrow and refuses one today', () => {
    expect(buildPlan({ ...req, examDate: addDays(today(), 1) }, seedTally()).tasks.length).toBeGreaterThan(1)
    expect(buildPlan({ ...req, examDate: today() }, seedTally()).tasks).toEqual([])
  })
})

describe('analytics', () => {
  it('counts streaks without punishing a day that is not over', () => {
    expect(streaks(new Set(['2026-03-01', '2026-03-02', '2026-03-03']), '2026-03-04')).toEqual({ current: 3, best: 3 })
    expect(streaks(new Set(['2026-03-01', '2026-03-02']), '2026-03-04')).toEqual({ current: 0, best: 2 })
    expect(streaks(new Set(), '2026-03-04')).toEqual({ current: 0, best: 0 })
  })
  it('produces a report for the sample account and for an empty one', () => {
    const full = buildReport({ sessions: seedSessions(), attempts: seedAttempts(), tally: seedTally() })
    expect(full.mastery).toHaveLength(5)
    expect(full.gaps[0].accuracy).toBeLessThanOrEqual(full.gaps.at(-1)!.accuracy)
    const empty = JSON.stringify(buildReport({ sessions: [], attempts: [], tally: {} }))
    expect(empty).not.toMatch(/NaN|Infinity/)
  })
})
