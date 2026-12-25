const STOP = new Set(
  'a an the and or but if then else of to in on at by for with from as is are was were be been being it its this that these those i you he she we they my your our their me him them do does did done can could will would shall should may might must not no so than too very what which who whom how why when where about into over under again more most some any each other such only own same just also has have had there here please give tell show explain describe'.split(
    ' ',
  ),
)

const stem = (w: string) => (w.length > 5 ? w.replace(/(ations?|ings?|ed|es|s)$/, '') : w.length > 3 ? w.replace(/s$/, '') : w)

export const tokenize = (s: string): string[] =>
  (s.toLowerCase().match(/[a-z0-9*+#]+/g) ?? []).filter((w) => !STOP.has(w) && (w.length > 1 || /[*]/.test(w))).map(stem)

export function sentences(text: string): string[] {
  return (text.replace(/\s+/g, ' ').match(/[^.!?]+(?:[.!?](?!\s|$)[^.!?]*)*[.!?]?/g) ?? [])
    .map((s) => s.trim())
    .filter((s) => s.length > 20)
}

export interface Doc<T> {
  item: T
  text: string
}

/** Okapi BM25 over small in-memory collections. `coverage` is the share of query terms found. */
export function rank<T>(query: string, docs: Doc<T>[]): { item: T; score: number; coverage: number }[] {
  const q = [...new Set(tokenize(query))]
  if (!q.length || !docs.length) return []
  const bags = docs.map((d) => tokenize(d.text))
  const avg = bags.reduce((n, b) => n + b.length, 0) / bags.length || 1
  const idf = new Map(
    q.map((t) => {
      const n = bags.filter((b) => b.includes(t)).length
      return [t, Math.log(1 + (docs.length - n + 0.5) / (n + 0.5))]
    }),
  )
  return docs
    .map((d, i) => {
      let score = 0
      let found = 0
      for (const t of q) {
        const f = bags[i].filter((w) => w === t).length
        if (!f) continue
        found++
        score += (idf.get(t)! * f * 2.4) / (f + 1.4 * (0.25 + (0.75 * bags[i].length) / avg))
      }
      return { item: d.item, score, coverage: found / q.length }
    })
    .filter((r) => r.score > 0)
    .sort((a, b) => b.score - a.score)
}

/** Most frequent content words, with their most common original spelling. */
export function keywords(text: string, limit = 8): string[] {
  const forms = new Map<string, Map<string, number>>()
  for (const w of text.match(/[A-Za-z][A-Za-z-]{3,}/g) ?? []) {
    const lower = w.toLowerCase()
    if (STOP.has(lower)) continue
    const f = forms.get(stem(lower)) ?? new Map<string, number>()
    f.set(lower, (f.get(lower) ?? 0) + 1)
    forms.set(stem(lower), f)
  }
  return [...forms.values()]
    .map((f) => ({ n: [...f.values()].reduce((a, b) => a + b, 0), w: [...f].sort((a, b) => b[1] - a[1])[0][0] }))
    .filter((x) => x.n > 1)
    .sort((a, b) => b.n - a.n)
    .slice(0, limit)
    .map((x) => x.w)
}

/** Extractive summary: the sentences that carry the most of the text's vocabulary, in reading order. */
export function keySentences(text: string, limit: number): string[] {
  const all = sentences(text)
  const freq = new Map<string, number>()
  for (const t of tokenize(text)) freq.set(t, (freq.get(t) ?? 0) + 1)
  return all
    .map((s, i) => {
      const t = tokenize(s)
      return { s, i, score: t.length < 4 || t.length > 45 ? 0 : t.reduce((n, w) => n + (freq.get(w) ?? 0), 0) / Math.sqrt(t.length) }
    })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .sort((a, b) => a.i - b.i)
    .map((x) => x.s)
}

export function definitionsIn(text: string): [string, string][] {
  const out: [string, string][] = []
  const re = /^((?:An? |The )?[A-Z][\w’' -]{2,48}?) (?:is|are|refers to|means|is defined as) ((?:an? |the |any |when |how ).{15,240})$/
  for (const s of sentences(text)) {
    const m = s.match(re)
    if (m && !/^(This|That|These|Those|It|There|Here|Which|What)\b/.test(m[1]) && !out.some(([t]) => t === m[1]))
      out.push([m[1].replace(/^(An?|The) /, '').replace(/^./, (c) => c.toUpperCase()), m[2].replace(/^./, (c) => c.toUpperCase())])
  }
  return out
}

export function formulasIn(text: string): string[] {
  return [
    ...new Set(
      text
        .split(/\n|(?<=[.;])\s/)
        .map((l) => l.trim())
        .filter((l) => l.length > 3 && l.length < 120 && /[A-Za-z0-9)\]]\s*[=≈≤≥]\s*[-A-Za-z0-9(√∑\\]/.test(l) && !/https?:|==|\b(def|const|let|var|import)\b/.test(l)),
    ),
  ].slice(0, 12)
}
