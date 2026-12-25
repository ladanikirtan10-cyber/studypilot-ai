import { ArrowLeft, MessageCircle, NotebookPen, Sparkles, Trash2 } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { useNavigate, useParams, useSearchParams } from 'react-router'
import { STATUS } from '@/components/library/status'
import { Badge } from '@/components/ui/Badge'
import { ButtonLink, IconButton } from '@/components/ui/Button'
import { SearchInput, Select } from '@/components/ui/Field'
import { ConfirmDialog } from '@/components/ui/Modal'
import { EmptyState, ErrorState, PageSkeleton } from '@/components/ui/States'
import { useDeleteDocument, useDocument } from '@/hooks/queries'
import { cn } from '@/lib/cn'
import { formatBytes, plural } from '@/lib/format'
import type { Passage } from '@/types'

function Highlight({ text, term }: { text: string; term: string }) {
  if (term.length < 2) return text
  const parts = text.split(new RegExp(`(${term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'gi'))
  return parts.map((p, i) => (i % 2 ? <mark key={i} className="rounded-[3px] bg-gold/60 text-ink">{p}</mark> : p))
}

export default function DocumentView() {
  const { docId = '' } = useParams()
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const { data: doc, error, refetch } = useDocument(docId)
  const del = useDeleteDocument()
  const [q, setQ] = useState('')
  const [confirm, setConfirm] = useState(false)
  const passage = params.get('passage')
  const page = params.get('page')

  useEffect(() => {
    if (!doc) return
    const el = (passage && document.getElementById(`p-${passage}`)) || (page && document.getElementById(`page-${page}`))
    if (el) el.scrollIntoView({ block: 'center' })
  }, [doc, passage, page])

  const chapters = useMemo(
    () =>
      (doc?.chapters ?? []).map((c) => {
        const byPage = new Map<number, Passage[]>()
        for (const p of c.passages) byPage.set(p.page, [...(byPage.get(p.page) ?? []), p])
        return { ...c, byPage: [...byPage] }
      }),
    [doc],
  )
  if (error) return <ErrorState error={error} onRetry={refetch} />
  if (!doc) return <PageSkeleton />
  const hits = q.length < 2 ? 0 : doc.chapters.flatMap((c) => c.passages).filter((p) => p.text.toLowerCase().includes(q.toLowerCase())).length
  const s = STATUS[doc.status]

  return (
    <div>
      <div className="flex flex-wrap items-start gap-x-4 gap-y-3">
        <IconButton icon={ArrowLeft} label="Back to library" onClick={() => navigate('/app/library')} className="-ml-2" />
        <div className="min-w-0 flex-1 basis-64">
          <h1 className="text-2xl leading-tight font-bold tracking-[-0.02em] break-words">{doc.name}</h1>
          <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-slate-ink">
            {doc.subject}, {plural(doc.pages, 'page')}, {formatBytes(doc.sizeBytes)}
            <Badge tone={s.tone} icon={s.icon}>
              {s.label}
            </Badge>
            {doc.isSample && <Badge>Sample</Badge>}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <ButtonLink to={`/app/tutor?doc=${doc.id}`} icon={MessageCircle}>Ask questions</ButtonLink>
          <ButtonLink to={`/app/notes?doc=${doc.id}`} icon={NotebookPen} variant="secondary">Generate notes</ButtonLink>
          <ButtonLink to={`/app/quiz?doc=${doc.id}`} icon={Sparkles} variant="secondary">Generate quiz</ButtonLink>
          <IconButton icon={Trash2} label="Delete document" onClick={() => setConfirm(true)} />
        </div>
      </div>
      <div className="mt-6 grid items-start gap-6 lg:grid-cols-[16rem_1fr]">
        <div className="lg:sticky lg:top-24">
          <SearchInput value={q} onChange={setQ} label="Search in this document" />
          <p role="status" className="mt-2 h-5 text-[0.8125rem] text-slate-ink">{q.length >= 2 && (hits ? `Found in ${plural(hits, 'passage')}` : 'No matches')}</p>
          <Select className="mt-2 lg:hidden" label="Jump to chapter" defaultValue="" onChange={(e) => document.getElementById(`ch-${e.target.value}`)?.scrollIntoView()} options={[{ value: '', label: 'Choose a chapter' }, ...doc.chapters.map((c) => ({ value: c.id, label: c.title }))]} />
          <nav aria-label="Chapters" className="mt-2 hidden max-h-[60vh] overflow-y-auto lg:block">
            <ul className="border-l">
              {doc.chapters.map((c) => (
                <li key={c.id}>
                  <a href={`#ch-${c.id}`} className="-ml-px block border-l-2 border-transparent py-1.5 pl-3.5 text-sm text-slate-ink hover:border-teal hover:text-ink">
                    {c.title}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        </div>
        {chapters.length ? (
          <article className="rounded-2xl border bg-white px-5 py-8 shadow-lift sm:px-12 sm:py-12">
            <div className="mx-auto max-w-[68ch] font-read text-[1.0625rem] leading-[1.75]">
              {chapters.map((c) => (
                <section key={c.id} id={`ch-${c.id}`} className="scroll-mt-28 not-first:mt-12">
                  <h2 className="text-[1.6rem] leading-tight font-semibold">{c.title}</h2>
                  {c.byPage.map(([n, ps]) => (
                    <div key={n} id={`page-${n}`} className="scroll-mt-28">
                      <p className="mt-6 mb-3 flex items-center gap-3 font-sans text-xs font-medium text-slate-ink after:h-px after:flex-1 after:bg-line">Page {n}</p>
                      {ps.map((p) => (
                        <p key={p.id} id={`p-${p.id}`} className={cn('mb-4 scroll-mt-28', p.id === passage && '-mx-4 rounded-lg bg-mint px-4 py-3')}>
                          <Highlight text={p.text} term={q.trim()} />
                        </p>
                      ))}
                    </div>
                  ))}
                </section>
              ))}
            </div>
          </article>
        ) : (
          <EmptyState icon={NotebookPen} title={doc.status === 'failed' ? 'This file could not be read' : 'Still reading this file'} body={doc.error ?? 'The text will show here once indexing finishes.'} action={<ButtonLink to="/app/library" variant="secondary">Back to library</ButtonLink>} />
        )}
      </div>
      <ConfirmDialog open={confirm} onClose={() => setConfirm(false)} title="Delete this document?" body={`“${doc.name}” and the notes made from it will be removed. This can’t be undone.`} confirmLabel="Delete document" danger loading={del.isPending} onConfirm={() => del.mutate(doc.id, { onSuccess: () => navigate('/app/library', { replace: true }) })} />
    </div>
  )
}
