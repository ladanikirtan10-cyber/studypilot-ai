import { Check, FileText, Library } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Button, ButtonLink } from '@/components/ui/Button'
import { SearchInput } from '@/components/ui/Field'
import { Modal } from '@/components/ui/Modal'
import { EmptyState } from '@/components/ui/States'
import { useDocuments } from '@/hooks/queries'
import { cn } from '@/lib/cn'

export function DocumentPicker({ open, onClose, selected, onSave }: { open: boolean; onClose: () => void; selected: string[]; onSave: (ids: string[]) => void }) {
  const { data = [] } = useDocuments()
  const [ids, setIds] = useState(selected)
  const [q, setQ] = useState('')
  useEffect(() => {
    if (open) {
      setIds(selected)
      setQ('')
    }
  }, [open, selected])
  const ready = data.filter((d) => d.status === 'indexed')
  const shown = ready.filter((d) => `${d.name} ${d.subject}`.toLowerCase().includes(q.toLowerCase()))
  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Choose documents"
      description="Answers will use only these. With none selected, the tutor searches your whole library."
      footer={
        <>
          <Button variant="ghost" disabled={!ids.length} onClick={() => setIds([])}>
            Clear selection
          </Button>
          <Button
            onClick={() => {
              onSave(ids)
              onClose()
            }}
          >
            {ids.length ? `Use ${ids.length} selected` : 'Use whole library'}
          </Button>
        </>
      }
    >
      {ready.length ? (
        <>
          <SearchInput value={q} onChange={setQ} label="Search documents" />
          <ul className="mt-3 grid max-h-72 gap-1.5 overflow-y-auto p-0.5">
            {shown.map((d) => {
              const on = ids.includes(d.id)
              return (
                <li key={d.id}>
                  <button
                    type="button"
                    role="checkbox"
                    aria-checked={on}
                    onClick={() => setIds((l) => (on ? l.filter((x) => x !== d.id) : [...l, d.id]))}
                    className={cn('flex w-full items-center gap-3 rounded-lg border p-3 text-left', on ? 'border-teal bg-mint-soft' : 'hover:border-line-strong')}
                  >
                    <FileText className="size-5 shrink-0 text-teal-deep" aria-hidden />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-semibold">{d.name}</span>
                      <span className="text-xs text-slate-ink">{d.subject}</span>
                    </span>
                    <span className={cn('grid size-5 place-items-center rounded-xs border-2', on ? 'border-teal-deep bg-teal-deep text-white' : 'border-[#b4c2bd]')}>{on && <Check className="size-3.5" strokeWidth={3} aria-hidden />}</span>
                  </button>
                </li>
              )
            })}
            {!shown.length && <li className="py-6 text-center text-sm text-slate-ink">No document matches “{q}”.</li>}
          </ul>
        </>
      ) : (
        <EmptyState icon={Library} title="Nothing indexed yet" body="Upload a document and it will appear here once it has been read." action={<ButtonLink to="/app/library?upload=1">Upload a document</ButtonLink>} />
      )}
    </Modal>
  )
}
