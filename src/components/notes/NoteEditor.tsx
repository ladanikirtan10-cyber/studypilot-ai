import { Bold, Check, Download, Heading2, Italic, List, MoreHorizontal, Pencil, Printer, Quote, Trash2 } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Button, IconButton } from '@/components/ui/Button'
import { CopyButton } from '@/components/ui/CopyButton'
import { Dropdown } from '@/components/ui/Dropdown'
import { Markdown } from '@/components/ui/Markdown'
import { timeAgo } from '@/lib/date'
import { downloadFile } from '@/lib/format'
import type { Note } from '@/types'

const TOOLS = [
  { icon: Heading2, label: 'Heading', line: '## ' },
  { icon: Bold, label: 'Bold', wrap: '**' },
  { icon: Italic, label: 'Italic', wrap: '*' },
  { icon: List, label: 'Bulleted list', line: '- ' },
  { icon: Quote, label: 'Quote', line: '> ' },
] as const

/** Reads as a page, edits as Markdown, and saves shortly after typing stops. */
export function NoteEditor({ note, onSave, onDelete }: { note: Note; onSave: (patch: Pick<Note, 'title' | 'markdown'>) => Promise<unknown>; onDelete: () => void }) {
  const [editing, setEditing] = useState(false)
  const [title, setTitle] = useState(note.title)
  const [body, setBody] = useState(note.markdown)
  const [state, setState] = useState<'saved' | 'saving'>('saved')
  const area = useRef<HTMLTextAreaElement>(null)
  const latest = useRef({ title, markdown: body })
  latest.current = { title: title.trim() || 'Untitled note', markdown: body }
  const save = useRef(onSave)
  save.current = onSave
  const dirty = title !== note.title || body !== note.markdown

  useEffect(() => {
    if (!dirty) return setState('saved')
    setState('saving')
    const t = setTimeout(() => void save.current(latest.current), 600)
    return () => clearTimeout(t)
  }, [dirty, title, body])
  // Leaving mid-pause must not lose the last edit.
  const pending = useRef(false)
  pending.current = dirty
  useEffect(() => () => void (pending.current && save.current(latest.current)), [])

  const format = (t: (typeof TOOLS)[number]) => {
    const el = area.current
    if (!el) return
    const [a, b] = [el.selectionStart, el.selectionEnd]
    let next: string
    let caret: [number, number]
    if ('wrap' in t) {
      const inner = body.slice(a, b) || 'text'
      next = body.slice(0, a) + t.wrap + inner + t.wrap + body.slice(b)
      caret = [a + t.wrap.length, a + t.wrap.length + inner.length]
    } else {
      const start = body.lastIndexOf('\n', a - 1) + 1
      next = body.slice(0, start) + t.line + body.slice(start)
      caret = [a + t.line.length, b + t.line.length]
    }
    setBody(next)
    requestAnimationFrame(() => {
      el.focus()
      el.setSelectionRange(...caret)
    })
  }
  const file = title.replace(/[^\w\s-]/g, '').trim().replace(/\s+/g, '-').toLowerCase() || 'note'

  return (
    <article className="rounded-2xl border bg-white shadow-lift">
      <header className="flex flex-wrap items-center gap-1 border-b px-4 py-2.5 sm:px-6 print:hidden">
        <p role="status" className="mr-auto flex items-center gap-1.5 text-[0.8125rem] text-slate-ink">
          {state === 'saving' ? 'Saving' : <><Check className="size-3.5 text-success-ink" aria-hidden /> Saved {timeAgo(note.updatedAt).toLowerCase()}</>}
        </p>
        <CopyButton text={`# ${title}\n\n${body}`} label="Copy note" />
        <Dropdown
          label="Export and options"
          trigger={(p) => <IconButton {...p} icon={MoreHorizontal} size="sm" label="Export and options" />}
          items={[
            { label: 'Export as Markdown', icon: Download, onSelect: () => downloadFile(`${file}.md`, `# ${title}\n\n${body}\n`, 'text/markdown') },
            { label: 'Print or save as PDF', icon: Printer, onSelect: () => { setEditing(false); setTimeout(() => window.print(), 250) } },
            { label: 'Delete note', icon: Trash2, danger: true, onSelect: onDelete },
          ]}
        />
        <Button size="sm" variant={editing ? 'primary' : 'secondary'} icon={editing ? Check : Pencil} onClick={() => setEditing((e) => !e)}>
          {editing ? 'Done' : 'Edit'}
        </Button>
      </header>
      <div className="print-area px-5 py-7 sm:px-10 sm:py-10">
        <div className="mx-auto max-w-[70ch]">
          {editing ? (
            <>
              <input aria-label="Note title" value={title} maxLength={120} onChange={(e) => setTitle(e.target.value)} className="w-full border-b border-dashed bg-transparent pb-2 font-read text-[1.75rem] leading-tight font-semibold outline-none focus:border-teal-deep" />
              <div role="toolbar" aria-label="Formatting" className="mt-4 flex gap-0.5 rounded-md border bg-ivory p-1">
                {TOOLS.map((t) => (
                  <IconButton key={t.label} size="sm" icon={t.icon} label={t.label} onClick={() => format(t)} />
                ))}
              </div>
              <textarea ref={area} aria-label="Note text, Markdown" value={body} onChange={(e) => setBody(e.target.value)} spellCheck className="mt-3 field-sizing-content min-h-80 w-full resize-y rounded-md border bg-white p-4 font-mono text-sm leading-relaxed" />
            </>
          ) : (
            <>
              <h2 className="font-read text-[1.9rem] leading-tight font-semibold tracking-[-0.01em]">{title}</h2>
              <Markdown className="mt-6 font-read text-[1.0625rem] leading-[1.75]">{body}</Markdown>
            </>
          )}
        </div>
      </div>
    </article>
  )
}
