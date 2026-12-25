import type { Chapter, NoteKind, StudyDocument } from '@/types'
import { conceptById } from '../seed/concepts'
import { definitionsIn, formulasIn, keySentences, keywords } from './text'

const HEAD: Record<NoteKind, string> = {
  summary: 'Summary',
  detailed: 'Detailed notes',
  definitions: 'Important definitions',
  formulas: 'Formulas',
  concepts: 'Key concepts',
}

const textOf = (c: Chapter) => c.passages.map((p) => p.text).join('\n')

function section(c: Chapter, kind: NoteKind): string {
  const k = c.conceptId ? conceptById.get(c.conceptId) : undefined
  const text = textOf(c)
  switch (kind) {
    case 'summary':
      return k ? `${k.definition}\n\n${k.takeaways.map((t) => `- ${t}`).join('\n')}` : keySentences(text, 4).map((s) => `- ${s}`).join('\n')
    case 'detailed':
      return k
        ? [k.explanation, k.formula && `**${k.formula.label}**\n\n$$${k.formula.tex}$$`, `**Worked example**\n\n${k.example}`, `**Remember**\n\n${k.takeaways.map((t) => `- ${t}`).join('\n')}`].filter(Boolean).join('\n\n')
        : c.passages
            .map((p) => ({ p, s: keySentences(p.text, 2) }))
            .filter((x) => x.s.length)
            .slice(0, 14)
            .map((x) => `**Page ${x.p.page}**\n\n${x.s.map((s) => `- ${s}`).join('\n')}`)
            .join('\n\n')
    case 'definitions': {
      const d = k ? [[k.name, k.definition] as [string, string], ...k.terms] : definitionsIn(text).slice(0, 12)
      return d.map(([t, m]) => `- **${t}:** ${m}`).join('\n')
    }
    case 'formulas':
      return k ? (k.formula ? `**${k.formula.label}**\n\n$$${k.formula.tex}$$` : '') : formulasIn(text).map((f) => `- \`${f}\``).join('\n')
    case 'concepts':
      return k
        ? `${[k.name, ...k.terms.map(([t]) => t)].map((t) => `- ${t}`).join('\n')}\n\nConnects to: ${k.related.map((r) => conceptById.get(r)!.name).join(', ')}.`
        : keywords(text, 10).map((w) => `- ${w[0].toUpperCase()}${w.slice(1)}`).join('\n')
  }
}

/** Returns null when the text holds nothing of the requested kind. */
export function buildNotes(doc: StudyDocument, chapterId: string | null, kind: NoteKind): { title: string; markdown: string } | null {
  const chapters = chapterId ? doc.chapters.filter((c) => c.id === chapterId) : doc.chapters
  const parts = chapters.map((c) => ({ c, body: section(c, kind).trim() })).filter((p) => p.body)
  if (!parts.length) return null
  const scope = chapterId ? chapters[0].title : doc.name.replace(/\.\w+$/, '')
  return {
    title: `${scope}: ${HEAD[kind].toLowerCase()}`,
    markdown: chapterId ? `## ${scope}\n\n${parts[0].body}` : parts.map((p) => `## ${p.c.title}\n\n${p.body}`).join('\n\n'),
  }
}
