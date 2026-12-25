import { FileText, MessageCircle, MoreHorizontal, NotebookPen, Sparkles, Trash2 } from 'lucide-react'
import { Link, useNavigate } from 'react-router'
import { Badge } from '@/components/ui/Badge'
import { IconButton } from '@/components/ui/Button'
import { Dropdown } from '@/components/ui/Dropdown'
import { cn } from '@/lib/cn'
import { fmtShort, toISO } from '@/lib/date'
import { formatBytes, plural } from '@/lib/format'
import type { FileType, StudyDocument } from '@/types'
import { STATUS } from './status'

/** A small sheet of paper with a folded corner and the file type on it. */
export function FileGlyph({ type, className }: { type: FileType; className?: string }) {
  return (
    <span aria-hidden className={cn('relative grid h-14 w-11 shrink-0 place-items-end rounded-[6px] rounded-tr-[14px] border border-line-strong bg-gradient-to-br from-white to-mint-soft shadow-rest', className)}>
      <span className="absolute top-0 right-0 size-3.5 rounded-bl-[6px] border-b border-l border-line-strong bg-mint" />
      <span className="absolute inset-x-2 top-4 grid gap-[3px]">
        <i className="h-[2px] w-4/5 rounded-full bg-[#c5ddd7]" />
        <i className="h-[2px] rounded-full bg-[#d8e6e2]" />
        <i className="h-[2px] w-3/5 rounded-full bg-[#d8e6e2]" />
      </span>
      <span className={cn('mb-1.5 w-full text-center text-[0.625rem] font-bold', type === 'pdf' ? 'text-error-ink' : 'text-teal-ink')}>{type.toUpperCase()}</span>
    </span>
  )
}

export function DocumentCard({ doc, view, onDelete }: { doc: StudyDocument; view: 'grid' | 'list'; onDelete: () => void }) {
  const go = useNavigate()
  const ready = doc.status === 'indexed'
  const s = STATUS[doc.status]
  const badge = (
    <Badge tone={s.tone} icon={s.icon} className={cn(doc.status === 'processing' && '[&_svg]:animate-spin')}>
      {s.label}
    </Badge>
  )
  const meta = `${formatBytes(doc.sizeBytes)}${doc.pages ? `, ${plural(doc.pages, 'page')}` : ''}, added ${fmtShort(toISO(new Date(doc.uploadedAt)))}`
  const menu = (
    <Dropdown
      label={`Actions for ${doc.name}`}
      trigger={(p) => <IconButton {...p} icon={MoreHorizontal} label={`Actions for ${doc.name}`} size="sm" />}
      items={[
        { label: 'Open', icon: FileText, disabled: !ready, onSelect: () => go(`/app/library/${doc.id}`) },
        { label: 'Ask questions', icon: MessageCircle, disabled: !ready, onSelect: () => go(`/app/tutor?doc=${doc.id}`) },
        { label: 'Generate notes', icon: NotebookPen, disabled: !ready, onSelect: () => go(`/app/notes?doc=${doc.id}`) },
        { label: 'Generate quiz', icon: Sparkles, disabled: !ready, onSelect: () => go(`/app/quiz?doc=${doc.id}`) },
        { label: 'Delete', icon: Trash2, danger: true, onSelect: onDelete },
      ]}
    />
  )
  const name = ready ? (
    <Link to={`/app/library/${doc.id}`} className="font-semibold break-words hover:text-teal-deep hover:underline">
      {doc.name}
    </Link>
  ) : (
    <span className="font-semibold break-words">{doc.name}</span>
  )
  const failure = doc.status === 'failed' && doc.error && <p className="mt-1.5 text-[0.8125rem] text-error-ink">{doc.error}</p>

  if (view === 'list')
    return (
      <article className="flex items-center gap-4 border-b px-4 py-3 last:border-b-0 hover:bg-mint-soft/60 sm:px-5">
        <FileGlyph type={doc.type} className="h-11 w-9 max-sm:hidden" />
        <div className="min-w-0 flex-1">
          <h3 className="text-sm">{name}</h3>
          <p className="text-[0.8125rem] text-slate-ink">
            {doc.subject}, {meta}
          </p>
          {failure}
        </div>
        {badge}
        {menu}
      </article>
    )
  return (
    <article className="flex flex-col rounded-xl border bg-white p-5 shadow-rest transition-[box-shadow,transform] duration-300 hover:-translate-y-0.5 hover:shadow-lift focus-within:z-10">
      <div className="flex items-start justify-between">
        <FileGlyph type={doc.type} />
        {menu}
      </div>
      <h3 className="mt-4 leading-snug">{name}</h3>
      <p className="mt-1 text-sm text-slate-ink">{doc.subject}</p>
      {failure}
      <div className="mt-auto flex flex-wrap items-center gap-2 pt-4">
        {badge}
        {doc.isSample && <Badge>Sample</Badge>}
      </div>
      <p className="mt-3 border-t pt-3 text-[0.8125rem] text-slate-ink">{meta}</p>
    </article>
  )
}
