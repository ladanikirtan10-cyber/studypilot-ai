import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { NotebookPen } from 'lucide-react'
import { useState } from 'react'
import { useSearchParams } from 'react-router'
import { AssistPanel, NOTE_KINDS } from '@/components/notes/AssistPanel'
import { NoteEditor } from '@/components/notes/NoteEditor'
import { ButtonLink } from '@/components/ui/Button'
import { Select } from '@/components/ui/Field'
import { ConfirmDialog } from '@/components/ui/Modal'
import { EmptyState, ErrorState, LoadingSkeleton, PageSkeleton } from '@/components/ui/States'
import { useToast } from '@/context/ToastContext'
import { keys, useDocuments } from '@/hooks/queries'
import { cn } from '@/lib/cn'
import { timeAgo } from '@/lib/date'
import { notesService } from '@/services/notesService'
import type { Note, NoteKind } from '@/types'

export default function Notes() {
  const [params, setParams] = useSearchParams()
  const qc = useQueryClient()
  const toast = useToast()
  const { data: all, error, refetch } = useDocuments()
  const docs = (all ?? []).filter((d) => d.status === 'indexed')
  const doc = docs.find((d) => d.id === params.get('doc')) ?? docs[0]
  const chapterId = doc?.chapters.some((c) => c.id === params.get('chapter')) ? params.get('chapter') : null
  const chapter = doc?.chapters.find((c) => c.id === chapterId)
  const [removing, setRemoving] = useState<Note | null>(null)
  const go = (p: Record<string, string | null>) => {
    const next = new URLSearchParams(params)
    for (const [k, v] of Object.entries(p)) v ? next.set(k, v) : next.delete(k)
    setParams(next, { replace: true })
  }
  const notes = useQuery({ queryKey: keys.notes(doc?.id ?? ''), queryFn: () => notesService.list(doc!.id), enabled: !!doc })
  const list = (notes.data ?? []).filter((n) => !chapterId || n.chapterId === chapterId)
  const note = list.find((n) => n.id === params.get('note')) ?? list[0]
  const refresh = () => qc.invalidateQueries({ queryKey: keys.notes(doc?.id ?? '') })
  const gen = useMutation({
    mutationFn: (kind: NoteKind) => notesService.generate({ documentId: doc!.id, chapterId, kind }),
    onSuccess: async (n) => {
      await refresh()
      go({ doc: n.documentId, note: n.id })
    },
    onError: (e) => toast.error(e.message),
  })

  if (error) return <ErrorState error={error} onRetry={refetch} />
  if (!all) return <PageSkeleton />
  if (!doc)
    return (
      <EmptyState icon={NotebookPen} title="Add a document first" body="Notes are written from the documents in your library. Upload one and come back." action={<ButtonLink to="/app/library?upload=1">Upload a document</ButtonLink>} className="py-24" />
    )
  const chapterButton = (id: string | null, label: string) => (
    <li key={id ?? 'all'}>
      <button type="button" aria-pressed={chapterId === id} onClick={() => go({ doc: doc.id, chapter: id, note: null })} className={cn('w-full rounded-md px-3 py-2 text-left text-sm', chapterId === id ? 'bg-mint font-semibold text-teal-ink' : 'text-slate-ink hover:bg-mint-soft hover:text-ink')}>
        {label}
      </button>
    </li>
  )

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-5 lg:grid-cols-[15.5rem_minmax(0,1fr)] xl:grid-cols-[15.5rem_minmax(0,1fr)_17rem]">
      <aside aria-label="Document" className="rounded-xl border bg-white p-4 shadow-rest lg:sticky lg:top-24 print:hidden">
        <Select label="Document" value={doc.id} onChange={(e) => go({ doc: e.target.value, chapter: null, note: null })} options={docs.map((d) => ({ value: d.id, label: d.name }))} />
        <Select className="mt-3 lg:hidden" label="Chapter" value={chapterId ?? ''} onChange={(e) => go({ doc: doc.id, chapter: e.target.value || null, note: null })} options={[{ value: '', label: 'Whole document' }, ...doc.chapters.map((c) => ({ value: c.id, label: c.title }))]} />
        <h2 className="mt-5 mb-1.5 text-[0.8125rem] font-semibold max-lg:hidden">Chapters</h2>
        <ul className="-mx-1 max-h-72 overflow-y-auto max-lg:hidden">
          {chapterButton(null, 'Whole document')}
          {doc.chapters.map((c) => chapterButton(c.id, c.title))}
        </ul>
        {list.length > 0 && (
          <>
            <h2 className="mt-5 mb-1.5 text-[0.8125rem] font-semibold">Saved notes</h2>
            <ul className="-mx-1 max-h-64 overflow-y-auto">
              {list.map((n) => {
                const Icon = NOTE_KINDS.find((k) => k.kind === n.kind)!.icon
                return (
                  <li key={n.id}>
                    <button type="button" aria-current={n.id === note?.id ? 'true' : undefined} onClick={() => go({ doc: doc.id, note: n.id })} className={cn('flex w-full gap-2.5 rounded-md px-3 py-2 text-left text-sm', n.id === note?.id ? 'bg-gold-soft' : 'hover:bg-mint-soft')}>
                      <Icon className="mt-0.5 size-4 shrink-0 text-gold-ink" aria-hidden />
                      <span className="min-w-0">
                        <span className="block truncate font-medium">{n.title}</span>
                        <span className="text-xs text-slate-ink">{timeAgo(n.updatedAt)}</span>
                      </span>
                    </button>
                  </li>
                )
              })}
            </ul>
          </>
        )}
      </aside>
      <div className="min-w-0">
        {gen.isPending || notes.isPending ? (
          <div role="status" aria-label="Writing notes" className="grid gap-4 rounded-2xl border bg-white p-8 shadow-lift sm:p-12">
            <LoadingSkeleton className="h-9 w-2/3" />
            {[100, 94, 97, 60, 0, 90, 96, 72].map((w, i) => (w ? <LoadingSkeleton key={i} className="h-4" /> : <span key={i} className="h-2" />))}
          </div>
        ) : note ? (
          <NoteEditor key={note.id} note={note} onSave={(p) => notesService.update(note.id, p).then(refresh, (e: Error) => toast.error(e.message))} onDelete={() => setRemoving(note)} />
        ) : (
          <div className="rounded-2xl border bg-white shadow-rest">
            <EmptyState icon={NotebookPen} title={`No notes on ${chapter ? chapter.title.toLowerCase() : 'this document'} yet`} body="Choose what to generate. You can edit the result, then export it." className="py-20" />
          </div>
        )}
      </div>
      <div className="lg:col-start-2 xl:sticky xl:top-24 xl:col-start-3 print:hidden">
        <AssistPanel busy={gen.isPending ? gen.variables : null} disabled={!doc} onGenerate={(k) => gen.mutate(k)} docId={doc.id} topic={chapter?.title} />
      </div>
      <ConfirmDialog
        open={!!removing}
        onClose={() => setRemoving(null)}
        title="Delete this note?"
        body={`“${removing?.title}” will be removed. This can’t be undone.`}
        confirmLabel="Delete note"
        danger
        onConfirm={async () => {
          if (removing) await notesService.remove(removing.id)
          setRemoving(null)
          go({ note: null })
          void refresh()
          toast.success('Note deleted')
        }}
      />
    </div>
  )
}
