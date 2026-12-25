import { clamp } from '@/lib/format'
import type { Chapter, FileType, Passage } from '@/types'

const MAX_PASSAGES = 500

export function fileTypeOf(name: string): FileType | null {
  const ext = name.toLowerCase().split('.').pop()
  return ext === 'pdf' ? 'pdf' : ext === 'txt' ? 'txt' : ext === 'md' || ext === 'markdown' ? 'md' : null
}

async function pdfPages(file: File): Promise<string[]> {
  const [pdfjs, worker] = await Promise.all([import('pdfjs-dist'), import('pdfjs-dist/build/pdf.worker.min.mjs?url')])
  pdfjs.GlobalWorkerOptions.workerSrc = worker.default
  const task = pdfjs.getDocument({ data: await file.arrayBuffer() })
  const pdf = await task.promise
  const pages: string[] = []
  for (let n = 1; n <= pdf.numPages; n++) {
    const content = await (await pdf.getPage(n)).getTextContent()
    pages.push(content.items.map((i) => ('str' in i ? i.str + (i.hasEOL ? '\n' : '') : '')).join(''))
  }
  await task.destroy()
  return pages
}

/** Packs paragraphs into passages of roughly one screen of text. */
export function chunk(text: string, page: number, prefix: string): Passage[] {
  const out: string[] = []
  for (const para of text.split(/\n\s*\n/)) {
    const clean = para.replace(/\s*\n\s*/g, ' ').trim()
    if (clean.length < 3) continue
    const last = out.at(-1)
    if (last && last.length + clean.length < 420) out[out.length - 1] = `${last} ${clean}`
    else if (clean.length <= 700) out.push(clean)
    else {
      let buf = ''
      for (const s of clean.match(/[^.!?]+[.!?]*\s*/g) ?? [clean]) {
        if (buf.length + s.length > 600 && buf) {
          out.push(buf.trim())
          buf = ''
        }
        buf += s
      }
      if (buf.trim()) out.push(buf.trim())
    }
  }
  return out.map((t, i) => ({ id: `${prefix}_p${page}_${i}`, page, text: t }))
}

const HEADINGS = [
  /^#{1,3}\s+(.{2,80})$/,
  /^((?:chapter|section|unit|module|part|lecture)\s+[\dIVX]+[.:]?.{0,70})$/i,
  // Case matters here: "2.1 Loss functions" is a heading, "12 people came" is not.
  /^(\d{1,2}(?:\.\d{1,2})?\.?\s+[A-Z][^.!?]{2,70})$/,
]
const headingIn = (line: string) => {
  for (const h of HEADINGS) {
    const m = line.match(h)
    if (m) return m[1].trim()
  }
  return null
}

/** Splits on headings when the text has them, otherwise on runs of pages. */
export function toChapters(pages: string[], docId: string): Chapter[] {
  const chapters: { title: string; passages: Passage[] }[] = []
  let headings = 0
  pages.forEach((raw, i) => {
    let buf: string[] = []
    let part = 0
    const flush = () => {
      const passages = chunk(buf.join('\n'), i + 1, `${docId}_${part++}`)
      buf = []
      if (!passages.length) return
      if (!chapters.length) chapters.push({ title: 'Introduction', passages: [] })
      chapters.at(-1)!.passages.push(...passages)
    }
    for (const line of raw.split('\n')) {
      const title = headingIn(line.trim())
      if (!title) {
        buf.push(line)
        continue
      }
      flush()
      headings++
      chapters.push({ title, passages: [] })
    }
    flush()
  })
  let result = chapters.filter((c) => c.passages.length)
  if (!headings && pages.length > 3) {
    const all = result.flatMap((c) => c.passages)
    const size = clamp(Math.ceil(pages.length / 8), 2, 20)
    result = Array.from({ length: Math.ceil(pages.length / size) }, (_, i) => {
      const [from, to] = [i * size + 1, Math.min((i + 1) * size, pages.length)]
      return { title: from === to ? `Page ${from}` : `Pages ${from} to ${to}`, passages: all.filter((p) => p.page >= from && p.page <= to) }
    }).filter((c) => c.passages.length)
  } else if (!headings && result[0]) result[0].title = 'Full text'
  let budget = MAX_PASSAGES
  return result.flatMap((c, i) => {
    const passages = c.passages.slice(0, Math.max(0, budget))
    budget -= passages.length
    return passages.length ? [{ id: `${docId}_ch${i + 1}`, title: c.title, passages }] : []
  })
}

export async function parseFile(file: File, docId: string): Promise<{ pages: number; chapters: Chapter[] }> {
  const type = fileTypeOf(file.name)
  let pages: string[]
  if (type === 'pdf') {
    try {
      pages = await pdfPages(file)
    } catch (e) {
      const locked = e instanceof Error && e.name === 'PasswordException'
      throw new Error(locked ? 'This PDF is password protected. Remove the password and upload it again.' : 'This PDF could not be opened. It may be damaged.')
    }
  } else pages = [await file.text()]
  const chapters = toChapters(pages, docId)
  if (!chapters.length)
    throw new Error(type === 'pdf' ? 'No readable text found. This looks like a scan, which needs text recognition first.' : 'This file has no text in it.')
  return { pages: pages.length, chapters }
}
