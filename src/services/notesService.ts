import { uid } from '@/lib/format'
import type { Note, NoteKind } from '@/types'
import { ApiError, request } from './apiClient'
import { pick } from './config'
import { db, save } from './mock/db'
import { buildNotes } from './mock/engine/notes'
import { wait } from './mock/latency'

export interface GenerateNoteInput {
  documentId: string
  chapterId: string | null
  kind: NoteKind
}
export interface NotesService {
  list(documentId: string): Promise<Note[]>
  generate(input: GenerateNoteInput): Promise<Note>
  update(id: string, patch: Pick<Note, 'title' | 'markdown'>): Promise<Note>
  remove(id: string): Promise<void>
}

const live: NotesService = {
  list: (documentId) => request('/notes', { query: { documentId } }),
  generate: (body) => request('/notes/generate', { method: 'POST', body }),
  update: (id, body) => request(`/notes/${id}`, { method: 'PUT', body }),
  remove: (id) => request(`/notes/${id}`, { method: 'DELETE' }),
}

const mock: NotesService = {
  async list(documentId) {
    await wait(120)
    return structuredClone(db().notes.filter((n) => n.documentId === documentId)).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
  },
  async generate({ documentId, chapterId, kind }) {
    await wait(900)
    const doc = db().documents.find((d) => d.id === documentId)
    if (!doc || doc.status !== 'indexed') throw new ApiError('Choose a document that has finished indexing.', 422)
    const built = buildNotes(doc, chapterId, kind)
    if (!built)
      throw new ApiError(
        kind === 'formulas' ? 'No formulas were found in this selection. Try another chapter or the whole document.' : 'Nothing like that was found in this selection. Try the whole document.',
        422,
      )
    const note: Note = { ...built, id: uid('note'), documentId, chapterId, kind, updatedAt: new Date().toISOString(), engine: 'demo' }
    db().notes.unshift(note)
    save()
    return structuredClone(note)
  },
  async update(id, patch) {
    await wait(120)
    const n = db().notes.find((x) => x.id === id)
    if (!n) throw new ApiError('This note no longer exists.', 404)
    Object.assign(n, patch, { updatedAt: new Date().toISOString() })
    save()
    return structuredClone(n)
  },
  async remove(id) {
    db().notes = db().notes.filter((n) => n.id !== id)
    save()
  },
}

export const notesService = pick(live, mock)
