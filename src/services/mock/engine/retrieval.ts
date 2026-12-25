import type { Chapter, Citation, Passage, StudyDocument } from '@/types'
import { rank } from './text'

export interface Hit {
  document: StudyDocument
  chapter: Chapter
  passage: Passage
  score: number
  /** Share of the question's terms found in the passage. */
  coverage: number
}

/** Searches indexed passages. An empty `documentIds` means the whole library. */
export function retrieve(query: string, documents: StudyDocument[], documentIds: string[] = [], limit = 3): Hit[] {
  const scope = documents.filter((d) => d.status === 'indexed' && (!documentIds.length || documentIds.includes(d.id)))
  const docs = scope.flatMap((document) =>
    document.chapters.flatMap((chapter) =>
      chapter.passages.map((passage) => ({ item: { document, chapter, passage }, text: `${chapter.title}. ${passage.text}` })),
    ),
  )
  return rank(query, docs)
    .slice(0, limit)
    .map(({ item, ...match }) => ({ ...item, ...match }))
}

export const toCitation = (h: Hit): Citation => ({
  id: h.passage.id,
  documentId: h.document.id,
  documentName: h.document.name,
  page: h.passage.page,
  excerpt: h.passage.text.length > 240 ? `${h.passage.text.slice(0, 237).trimEnd()}…` : h.passage.text,
})
