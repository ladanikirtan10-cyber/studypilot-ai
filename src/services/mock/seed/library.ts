import { addDays, today } from '@/lib/date'
import type { Chapter, StudyDocument, Subject } from '@/types'
import { CONCEPTS } from './concepts'

function chaptersFor(subject: Subject, docId: string): Chapter[] {
  return CONCEPTS.filter((c) => c.subject === subject).map((c, i) => ({
    id: `${docId}_ch${i + 1}`,
    title: c.name,
    conceptId: c.id,
    passages: c.passages.map((text, p) => ({ id: `${docId}_${i}_${p}`, page: 2 + i * 3 + p, text })),
  }))
}

const at = (daysAgo: number) => `${addDays(today(), -daysAgo)}T10:20:00`

const make = (id: string, name: string, subject: Subject, sizeBytes: number, daysAgo: number): StudyDocument => {
  const chapters = chaptersFor(subject, id)
  return { id, name, subject, type: 'pdf', sizeBytes, pages: chapters.length * 3 + 1, uploadedAt: at(daysAgo), status: 'indexed', isSample: true, chapters }
}

export const seedDocuments = (): StudyDocument[] => [
  make('doc_ml', 'Machine Learning Lecture Notes.pdf', 'Machine Learning', 2_840_000, 24),
  make('doc_dl', 'Deep Learning Foundations.pdf', 'Deep Learning', 4_120_000, 17),
  make('doc_py', 'Python in Practice.pdf', 'Python', 1_310_000, 31),
  make('doc_ds', 'Data Structures Handbook.pdf', 'Data Structures', 2_260_000, 12),
  make('doc_ai', 'Artificial Intelligence Reading Pack.pdf', 'Artificial Intelligence', 1_970_000, 6),
  {
    id: 'doc_exam',
    name: 'Machine Learning exam checklist.md',
    subject: 'Machine Learning',
    type: 'md',
    sizeBytes: 1_900,
    pages: 1,
    uploadedAt: at(3),
    status: 'indexed',
    isSample: true,
    chapters: [
      {
        id: 'doc_exam_ch1',
        title: 'Exam format',
        passages: [
          { id: 'doc_exam_0', page: 1, text: 'The Machine Learning examination lasts two hours. Section A has twenty multiple choice questions. Section B has four short problems, and at least one asks for a gradient descent update by hand.' },
          { id: 'doc_exam_1', page: 1, text: 'Topics to prepare are bias and variance, gradient descent, regularization, decision trees and model evaluation. Neural networks appear only as background for backpropagation.' },
        ],
      },
    ],
  },
]
