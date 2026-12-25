import { uid } from '@/lib/format'
import type { ChatEvent, ChatMessage, Conversation } from '@/types'
import { ApiError, request, streamEvents } from './apiClient'
import { pick } from './config'
import { db, save } from './mock/db'
import { answer } from './mock/engine/tutor'
import { wait } from './mock/latency'
import { CONCEPTS } from './mock/seed/concepts'

export interface SendOptions {
  signal: AbortSignal
  /** Replace the last reply instead of adding a new question. */
  regenerate?: boolean
}

export interface ChatService {
  list(): Promise<Conversation[]>
  create(documentIds: string[]): Promise<Conversation>
  rename(id: string, title: string): Promise<void>
  setDocuments(id: string, documentIds: string[]): Promise<void>
  remove(id: string): Promise<void>
  feedback(id: string, messageId: string, value: ChatMessage['feedback']): Promise<void>
  send(id: string, text: string, o: SendOptions): AsyncGenerator<ChatEvent>
}

const live: ChatService = {
  list: () => request('/chat/conversations'),
  create: (documentIds) => request('/chat/conversations', { method: 'POST', body: { documentIds } }),
  rename: (id, title) => request(`/chat/conversations/${id}`, { method: 'PATCH', body: { title } }),
  setDocuments: (id, documentIds) => request(`/chat/conversations/${id}`, { method: 'PATCH', body: { documentIds } }),
  remove: (id) => request(`/chat/conversations/${id}`, { method: 'DELETE' }),
  feedback: (id, messageId, value) => request(`/chat/conversations/${id}/messages/${messageId}/feedback`, { method: 'PUT', body: { value } }),
  send: (id, text, { signal, regenerate }) =>
    streamEvents<ChatEvent>(`/chat/conversations/${id}/messages`, { method: 'POST', body: { text, regenerate: !!regenerate }, signal }),
}

const find = (id: string) => {
  const c = db().conversations.find((x) => x.id === id)
  if (!c) throw new ApiError('This conversation no longer exists.', 404)
  return c
}
const weakest = () => {
  const t = db().tally
  const acc = (id: string) => (t[id] ? t[id].correct / t[id].total : 1)
  return [...CONCEPTS].sort((a, b) => acc(a.id) - acc(b.id))[0] ?? null
}

const mock: ChatService = {
  async list() {
    await wait(120)
    return structuredClone(db().conversations).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
  },
  async create(documentIds) {
    const c: Conversation = { id: uid('chat'), title: 'New conversation', updatedAt: new Date().toISOString(), documentIds, messages: [] }
    db().conversations.unshift(c)
    save()
    return structuredClone(c)
  },
  async rename(id, title) {
    find(id).title = title
    save()
  },
  async setDocuments(id, documentIds) {
    find(id).documentIds = documentIds
    save()
  },
  async remove(id) {
    db().conversations = db().conversations.filter((c) => c.id !== id)
    save()
  },
  async feedback(id, messageId, value) {
    const m = find(id).messages.find((x) => x.id === messageId)
    if (m) m.feedback = value
    save()
  },
  async *send(id, text, { signal, regenerate }) {
    const c = find(id)
    const now = () => new Date().toISOString()
    if (regenerate) {
      if (c.messages.at(-1)?.role === 'assistant') c.messages.pop()
    } else {
      c.messages.push({ id: uid('msg'), role: 'user', text, createdAt: now(), sections: [], citations: [], followUps: [], feedback: null, engine: 'demo' })
      if (c.messages.length === 1) c.title = text.length > 48 ? `${text.slice(0, 46).trimEnd()}…` : text
    }
    c.updatedAt = now()
    save()

    const draft = answer(text, {
      documents: db().documents,
      documentIds: c.documentIds,
      history: c.messages.slice(0, -1),
      settings: db().settings.ai,
      weakest,
    })
    const message: ChatMessage = { ...draft, id: uid('msg'), role: 'assistant', createdAt: now(), feedback: null, engine: 'demo', text: '', sections: [] }
    try {
      await wait(650, signal)
      if (draft.text)
        for (const w of draft.text.match(/\S+\s*/g) ?? []) {
          message.text += w
          yield { type: 'token', text: w }
          await wait(18, signal)
        }
      for (const s of draft.sections) {
        message.sections.push({ kind: s.kind, markdown: '' })
        yield { type: 'section', kind: s.kind }
        for (const w of s.markdown.match(/\S+\s*/g) ?? []) {
          message.sections.at(-1)!.markdown += w
          yield { type: 'token', text: w }
          await wait(9, signal)
        }
      }
    } catch (e) {
      if (!(e instanceof DOMException && e.name === 'AbortError')) throw e
      message.stopped = true
      message.citations = []
      message.followUps = []
    }
    const target = db().conversations.find((x) => x.id === id)
    if (target) {
      target.messages.push(message)
      target.updatedAt = now()
      save()
    }
    yield { type: 'done', message: structuredClone(message) }
  },
}

export const chatService = pick(live, mock)
