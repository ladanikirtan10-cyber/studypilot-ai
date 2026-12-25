import { formatBytes, uid } from '@/lib/format'
import type { StudyDocument } from '@/types'
import { ApiError, rawRequest, request } from './apiClient'
import { pick } from './config'
import { db, notify, save } from './mock/db'
import { fileTypeOf, parseFile } from './mock/engine/parseFile'
import { wait } from './mock/latency'

export const MAX_FILE_BYTES = 25 * 1024 * 1024

/** Shared request validation. Returns a message, or null when the file is fine. */
export function validateFile(file: { name: string; size: number }): string | null {
  if (!fileTypeOf(file.name)) return `${file.name} is not supported. Use a PDF, TXT or Markdown file.`
  if (file.size === 0) return `${file.name} is empty.`
  if (file.size > MAX_FILE_BYTES) return `${file.name} is ${formatBytes(file.size)}. The limit is 25 MB.`
  return null
}

export interface DocumentService {
  list(): Promise<StudyDocument[]>
  get(id: string): Promise<StudyDocument>
  /** Resolves once the file is stored. Indexing then continues on its own. */
  upload(file: File, subject: string, onProgress: (percent: number) => void): Promise<StudyDocument>
  remove(id: string): Promise<void>
}

const live: DocumentService = {
  list: () => request('/documents'),
  get: (id) => request(`/documents/${id}`),
  async upload(file, subject, onProgress) {
    const body = new FormData()
    body.set('file', file)
    body.set('subject', subject)
    onProgress(5)
    const res = await rawRequest('/documents', { method: 'POST', body })
    onProgress(100)
    return res.json()
  },
  remove: (id) => request(`/documents/${id}`, { method: 'DELETE' }),
}

async function index(doc: StudyDocument, file: File) {
  await wait(500)
  const current = () => db().documents.find((d) => d.id === doc.id)
  const target = current()
  if (!target) return
  target.status = 'processing'
  save()
  try {
    const [{ pages, chapters }] = await Promise.all([parseFile(file, doc.id), wait(1100)])
    const d = current()
    if (!d) return
    Object.assign(d, { pages, chapters, status: 'indexed' })
    if (!save()) {
      Object.assign(d, { chapters: [], status: 'failed', error: 'Browser storage is full. Delete a document and try again.' })
      save()
      return
    }
    notify({ kind: 'document', title: 'Document indexed', body: `${d.name} is ready to use.`, to: `/app/library/${d.id}` })
  } catch (e) {
    const d = current()
    if (d) Object.assign(d, { status: 'failed', error: e instanceof Error ? e.message : 'The file could not be read.' })
  }
  save()
}

const mock: DocumentService = {
  async list() {
    await wait(180)
    return structuredClone(db().documents)
  },
  async get(id) {
    await wait(120)
    const d = db().documents.find((x) => x.id === id)
    if (!d) throw new ApiError('This document is not in your library. It may have been deleted.', 404)
    return structuredClone(d)
  },
  async upload(file, subject, onProgress) {
    const problem = validateFile(file)
    if (problem) throw new ApiError(problem, 422)
    for (let p = 10; p <= 100; p += 15) {
      await wait(70)
      onProgress(Math.min(p, 100))
    }
    const doc: StudyDocument = {
      id: uid('doc'), name: file.name, subject, type: fileTypeOf(file.name)!, sizeBytes: file.size, pages: 0,
      uploadedAt: new Date().toISOString(), status: 'uploaded', isSample: false, chapters: [],
    }
    db().documents.unshift(doc)
    save()
    void index(doc, file)
    return structuredClone(doc)
  },
  async remove(id) {
    await wait(200)
    const d = db()
    d.documents = d.documents.filter((x) => x.id !== id)
    d.notes = d.notes.filter((n) => n.documentId !== id)
    for (const c of d.conversations) c.documentIds = c.documentIds.filter((x) => x !== id)
    save()
  },
}

export const documentService = pick(live, mock)
