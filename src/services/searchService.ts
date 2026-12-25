import { relativeDay } from '@/lib/date'
import type { SearchHit } from '@/types'
import { request } from './apiClient'
import { pick } from './config'
import { db } from './mock/db'
import { CONCEPTS } from './mock/seed/concepts'

export interface SearchService {
  search(query: string): Promise<SearchHit[]>
}
const live: SearchService = { search: (q) => request('/search', { query: { q } }) }

export const PAGE_HITS: SearchHit[] = (
  [
    ['Dashboard', 'Progress, plan and recommendations', '/app'],
    ['AI Tutor', 'Ask questions about your material', '/app/tutor'],
    ['My Library', 'Upload and manage documents', '/app/library'],
    ['Smart Notes', 'Summaries, definitions and formulas', '/app/notes'],
    ['Quiz Center', 'Practice with explained answers', '/app/quiz'],
    ['Study Planner', 'Calendar, tasks and flashcard review', '/app/planner'],
    ['Learning Analytics', 'Trends, mastery and gaps', '/app/analytics'],
    ['AI Study Agent', 'Prepare for an exam in one request', '/app/agent'],
    ['Settings', 'Profile, preferences and data', '/app/settings'],
  ] as const
).map(([title, detail, to]) => ({ id: to, group: 'Pages', title, detail, to }))

const mock: SearchService = {
  async search(query) {
    const words = query.toLowerCase().split(/\s+/).filter(Boolean)
    if (!words.length) return PAGE_HITS
    const match = (h: SearchHit, extra = '') => {
      const hay = `${h.title} ${h.detail} ${extra}`.toLowerCase()
      return words.every((w) => hay.includes(w))
    }
    const d = db()
    const groups: SearchHit[][] = [
      PAGE_HITS.filter((h) => match(h)),
      d.documents.map((x): SearchHit => ({ id: x.id, group: 'Documents', title: x.name, detail: x.subject, to: `/app/library/${x.id}` })).filter((h) => match(h)),
      CONCEPTS.map((c): SearchHit => ({ id: c.id, group: 'Concepts', title: c.name, detail: c.subject, to: `/app/tutor?ask=${encodeURIComponent(`Explain ${c.name.toLowerCase()}`)}` })).filter((h) =>
        match(h, conceptAliases.get(h.id)),
      ),
      d.conversations.map((c): SearchHit => ({ id: c.id, group: 'Conversations', title: c.title, detail: `${c.messages.length} messages`, to: `/app/tutor/${c.id}` })).filter((h) => match(h)),
      d.tasks.filter((t) => !t.done).map((t): SearchHit => ({ id: t.id, group: 'Tasks', title: t.title, detail: `${t.subject}, ${relativeDay(t.date)}`, to: `/app/planner?date=${t.date}` })).filter((h) => match(h)),
    ]
    return groups.flatMap((g) => g.slice(0, 5))
  },
}
const conceptAliases = new Map(CONCEPTS.map((c) => [c.id, c.aliases.join(' ')]))
export const searchService = pick(live, mock)
