import { FolderOpen, LayoutGrid, List } from 'lucide-react'
import { useMemo, useState } from 'react'
import { useSearchParams } from 'react-router'
import { DocumentCard } from '@/components/library/DocumentCard'
import { UploadDropzone } from '@/components/library/UploadDropzone'
import { Button } from '@/components/ui/Button'
import { SearchInput, Segmented, Select } from '@/components/ui/Field'
import { ConfirmDialog } from '@/components/ui/Modal'
import { EmptyState, ErrorState, LoadingSkeleton } from '@/components/ui/States'
import { useDeleteDocument, useDocuments } from '@/hooks/queries'
import { cn } from '@/lib/cn'
import { plural } from '@/lib/format'
import type { StudyDocument } from '@/types'

type Sort = 'newest' | 'oldest' | 'name'
const VIEW_KEY = 'studypilot.library.view'

export default function Library() {
  const [params] = useSearchParams()
  const { data, error, refetch } = useDocuments()
  const del = useDeleteDocument()
  const [q, setQ] = useState('')
  const [subject, setSubject] = useState('all')
  const [type, setType] = useState('all')
  const [sort, setSort] = useState<Sort>('newest')
  const [view, setView] = useState<'grid' | 'list'>(() => (localStorage.getItem(VIEW_KEY) === 'list' ? 'list' : 'grid'))
  const [target, setTarget] = useState<StudyDocument | null>(null)

  const subjects = useMemo(() => [...new Set((data ?? []).map((d) => d.subject))].sort(), [data])
  const shown = useMemo(() => {
    const t = q.trim().toLowerCase()
    return (data ?? [])
      .filter((d) => (subject === 'all' || d.subject === subject) && (type === 'all' || d.type === type) && `${d.name} ${d.subject}`.toLowerCase().includes(t))
      .sort((a, b) => (sort === 'name' ? a.name.localeCompare(b.name) : (sort === 'newest' ? -1 : 1) * a.uploadedAt.localeCompare(b.uploadedAt)))
  }, [data, q, subject, type, sort])
  const reset = () => {
    setQ('')
    setSubject('all')
    setType('all')
  }
  const filtered = !!q || subject !== 'all' || type !== 'all'

  return (
    <div className="grid gap-6">
      <UploadDropzone focus={params.has('upload')} />
      <div className="flex flex-wrap items-center gap-2.5">
        <SearchInput value={q} onChange={setQ} label="Search documents" className="w-full sm:w-auto sm:min-w-56 sm:flex-1" />
        <Select hideLabel label="Subject" className="min-w-36 flex-1 sm:flex-none" value={subject} onChange={(e) => setSubject(e.target.value)} options={[{ value: 'all', label: 'All subjects' }, ...subjects.map((s) => ({ value: s, label: s }))]} />
        <Select hideLabel label="File type" className="min-w-32 flex-1 sm:flex-none" value={type} onChange={(e) => setType(e.target.value)} options={[{ value: 'all', label: 'All types' }, { value: 'pdf', label: 'PDF' }, { value: 'txt', label: 'Text' }, { value: 'md', label: 'Markdown' }]} />
        <Select hideLabel label="Sort by" className="min-w-36 flex-1 sm:flex-none" value={sort} onChange={(e) => setSort(e.target.value as Sort)} options={[{ value: 'newest', label: 'Newest first' }, { value: 'oldest', label: 'Oldest first' }, { value: 'name', label: 'Name' }]} />
        <Segmented
          label="View"
          value={view}
          onChange={(v) => {
            setView(v)
            localStorage.setItem(VIEW_KEY, v)
          }}
          options={[
            { value: 'grid', title: 'Grid view', label: <LayoutGrid className="size-4" aria-hidden /> },
            { value: 'list', title: 'List view', label: <List className="size-4" aria-hidden /> },
          ]}
        />
      </div>
      {error ? (
        <ErrorState error={error} onRetry={refetch} />
      ) : !data ? (
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {[0, 1, 2].map((i) => (
            <LoadingSkeleton key={i} className="h-60 rounded-xl" />
          ))}
        </div>
      ) : shown.length ? (
        <section aria-label="Documents">
          <p role="status" className="mb-3 text-sm text-slate-ink">
            {filtered ? `${shown.length} of ${plural(data.length, 'document')}` : plural(data.length, 'document')}
          </p>
          <div className={cn(view === 'grid' ? 'grid gap-5 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4' : 'rounded-xl border bg-white shadow-rest')}>
            {shown.map((d) => (
              <DocumentCard key={d.id} doc={d} view={view} onDelete={() => setTarget(d)} />
            ))}
          </div>
        </section>
      ) : filtered ? (
        <EmptyState icon={FolderOpen} title="No documents match" body="Try a different name, or clear the filters." action={<Button variant="secondary" onClick={reset}>Clear filters</Button>} />
      ) : (
        <EmptyState icon={FolderOpen} title="Your library is empty" body="Add a chapter, a lecture handout or your own notes above to get started." />
      )}
      <ConfirmDialog
        open={!!target}
        onClose={() => setTarget(null)}
        title="Delete this document?"
        body={`“${target?.name}” and the notes made from it will be removed. This can’t be undone.`}
        confirmLabel="Delete document"
        danger
        loading={del.isPending}
        onConfirm={() => target && del.mutate(target.id, { onSettled: () => setTarget(null) })}
      />
    </div>
  )
}
