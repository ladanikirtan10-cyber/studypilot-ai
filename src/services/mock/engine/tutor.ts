import type { AnswerSection, AppSettings, ChatMessage, StudyDocument } from '@/types'
import { CONCEPTS, type Concept, conceptById } from '../seed/concepts'
import { QUESTION_BANK } from '../seed/questions'
import { retrieve, toCitation } from './retrieval'
import { keySentences } from './text'

export type Draft = Pick<ChatMessage, 'text' | 'sections' | 'citations' | 'followUps'>

/** Finds the curated concept a question is about, preferring the longest alias. */
export function matchConcept(query: string): Concept | null {
  const q = ` ${query.toLowerCase().replace(/[^a-z0-9*\s-]/g, ' ').replace(/\s+/g, ' ')} `
  let best: { c: Concept; n: number } | null = null
  for (const c of CONCEPTS)
    for (const alias of [c.name.toLowerCase(), ...c.aliases]) {
      const at = q.indexOf(` ${alias}`)
      const next = q[at + alias.length + 1]
      if (at >= 0 && /[\s*s-]/.test(next ?? ' ') && (!best || alias.length > best.n)) best = { c, n: alias.length }
    }
  return best?.c ?? null
}

const bullets = (items: string[]) => items.map((i) => `- ${i}`).join('\n')

interface TutorContext {
  documents: StudyDocument[]
  documentIds: string[]
  history: ChatMessage[]
  settings: AppSettings['ai']
  weakest: () => Concept | null
}

function aboutConcept(c: Concept, lead: 'explain' | 'analogy', ctx: TutorContext): AnswerSection[] {
  const { depth, examples, definitions } = ctx.settings
  const out: AnswerSection[] = []
  let text = lead === 'analogy' ? c.analogy : c.explanation
  if (depth === 'concise') text = lead === 'analogy' ? c.analogy : `${c.definition}\n\n${c.explanation.split('\n\n')[0]}`
  if (depth === 'thorough' && lead === 'explain') text += `\n\n**Another way to see it.** ${c.analogy}`
  if (c.formula && depth !== 'concise' && lead === 'explain') text += `\n\n**${c.formula.label}**\n\n$$${c.formula.tex}$$`
  out.push({ kind: 'explanation', markdown: text })
  if (examples || lead === 'analogy') out.push({ kind: 'example', markdown: c.example })
  out.push({ kind: 'takeaways', markdown: bullets(depth === 'concise' ? c.takeaways.slice(0, 2) : c.takeaways) })
  if (definitions) out.push({ kind: 'definitions', markdown: c.terms.map(([t, d]) => `- **${t}:** ${d}`).join('\n') })
  return out
}

/** Builds a reply from curated content and retrieved passages. No language model is involved. */
export function answer(query: string, ctx: TutorContext): Draft {
  const q = query.toLowerCase().trim()
  const cite = (text: string, n = 2) => (ctx.settings.citations ? retrieve(text, ctx.documents, ctx.documentIds, n).map(toCitation) : [])
  const plain = (text: string, followUps: string[] = []): Draft => ({ text, sections: [], citations: [], followUps })
  const previous = () => {
    for (const m of [...ctx.history].reverse()) {
      const c = m.role === 'user' ? matchConcept(m.text) : m.sections.length ? matchConcept(m.sections[0].markdown) : null
      if (c) return c
    }
    return null
  }

  if (/^(hi|hey|hello|good (morning|afternoon|evening))\b/.test(q) && q.length < 40)
    return plain('Hello! Ask me about something you are studying, or choose a document above so I can answer from it.', ['Explain a difficult concept', 'Generate practice questions'])
  if (/^(thanks|thank you|great|ok|okay|got it)\b/.test(q) && q.length < 40)
    return plain('Glad that helped. Want to test yourself on it?', ['Generate practice questions', 'Explain with a real-world example'])

  const direct = matchConcept(q)

  if (/\b(summar|overview|key points|main points|tl;?dr)/.test(q)) {
    const scope = ctx.documents.filter((d) => d.status === 'indexed' && (ctx.documentIds.length ? ctx.documentIds.includes(d.id) : true))
    if (!scope.length) return plain('There is nothing indexed to summarize yet. Upload a document in My Library and I can work from it.')
    if (!direct || ctx.documentIds.length) {
      const doc = ctx.documentIds.length ? scope[0] : [...scope].sort((a, b) => b.uploadedAt.localeCompare(a.uploadedAt))[0]
      const parts = doc.chapters.slice(0, 6).map((ch) => ({ ch, s: keySentences(ch.passages.map((p) => p.text).join(' '), 1)[0] })).filter((p) => p.s)
      return {
        text: '',
        sections: [
          { kind: 'explanation', markdown: `**${doc.name}** covers ${doc.chapters.length === 1 ? 'one section' : `${doc.chapters.length} sections`}. Here is the most representative sentence from each.\n\n${parts.map((p) => `- **${p.ch.title}:** ${p.s}`).join('\n')}` },
          { kind: 'takeaways', markdown: bullets(keySentences(doc.chapters.flatMap((c) => c.passages.map((p) => p.text)).join(' '), 3)) },
        ],
        citations: ctx.settings.citations
          ? parts.slice(0, 3).map((p) => toCitation({ document: doc, chapter: p.ch, passage: p.ch.passages.find((x) => x.text.includes(p.s.slice(0, 40))) ?? p.ch.passages[0], score: 1, coverage: 1 }))
          : [],
        followUps: doc.chapters.slice(0, 2).map((c) => `Explain ${c.title.toLowerCase()}`).concat('Generate practice questions'),
      }
    }
  }

  if (/\b(practice|quiz|test me|questions?)\b/.test(q) && /\b(practice|quiz|test me|generate|give|create|make)\b/.test(q)) {
    const c = direct ?? previous() ?? ctx.weakest()
    const pool = QUESTION_BANK.filter((x) => (c ? x.conceptId === c.id : true)).slice(0, 3)
    if (c && pool.length)
      return {
        text: '',
        sections: [
          { kind: 'explanation', markdown: `Try these on **${c.name}** before you look at the answers.\n\n${pool.map((x, i) => `${i + 1}. ${x.prompt}${x.options && x.type === 'mcq' ? `\n${x.options.map((o) => `   - ${o}`).join('\n')}` : ''}`).join('\n')}` },
          { kind: 'takeaways', markdown: pool.map((x, i) => `${i + 1}. **${x.answers[0]}** ${x.explanation}`).join('\n') },
        ],
        citations: cite(c.name),
        followUps: [`Explain ${c.name.toLowerCase()}`, ...c.related.slice(0, 1).map((r) => `Practice questions on ${conceptById.get(r)!.name.toLowerCase()}`)],
      }
  }

  const wantsAnalogy = /\b(real[- ]?world|real[- ]?life|analogy|everyday|simple(r|st)?|simply|like i|eli5|another (way|example))\b/.test(q)
  const vague = /\b(difficult|hard|tricky) (concept|topic|idea)\b/.test(q)
  const followsUp = /\b(it|that|this|more|again|further|simpler|another|example)\b/.test(q) && q.split(/\s+/).length < 12
  const concept = direct ?? (vague ? ctx.weakest() : followsUp || wantsAnalogy ? previous() ?? (wantsAnalogy ? ctx.weakest() : null) : null)
  const hits = retrieve(query, ctx.documents, ctx.documentIds, 3)
  // Coverage, not raw score: scores are tiny when the library is one short file.
  const relevant = hits.length > 0 && hits[0].coverage >= 0.5

  // A chosen upload takes priority over the curated notes when it covers the question.
  const fromUpload = relevant && ctx.documentIds.length > 0 && !hits[0].document.isSample
  if (concept && !fromUpload)
    return {
      text: '',
      sections: aboutConcept(concept, wantsAnalogy ? 'analogy' : 'explain', ctx),
      citations: cite(`${concept.name} ${query}`),
      followUps: [
        wantsAnalogy ? `Explain ${concept.name.toLowerCase()} in detail` : 'Explain with a real-world example',
        ...concept.related.slice(0, 1).map((r) => `How does this relate to ${conceptById.get(r)!.name.toLowerCase()}?`),
        `Practice questions on ${concept.name.toLowerCase()}`,
      ],
    }

  if (relevant) {
    const picked = keySentences(hits.map((h) => h.passage.text).join(' '), ctx.settings.depth === 'concise' ? 2 : 4)
    return {
      text: '',
      sections: [
        { kind: 'explanation', markdown: `The closest match in your documents is **${hits[0].chapter.title}** in *${hits[0].document.name}*.\n\n${hits[0].passage.text}` },
        ...(picked.length > 1 ? [{ kind: 'takeaways' as const, markdown: bullets(picked) }] : []),
      ],
      citations: hits.map(toCitation),
      followUps: ['Summarize my uploaded notes', 'Generate practice questions'],
    }
  }

  return plain(
    ctx.documentIds.length
      ? 'I could not find anything about that in the selected documents. Try rephrasing it with a term from the text, or clear the selection to search your whole library.'
      : 'I could not find that in your library. This demo tutor only knows the sample topics and the files you upload. Try one of these, or add a document that covers it.',
    ['Explain gradient descent', 'What is a hash table?', 'Explain attention with a real-world example'],
  )
}
