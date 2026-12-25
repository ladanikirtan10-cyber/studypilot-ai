import { AnimatePresence, motion } from 'framer-motion'
import { FileText } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'
import { cn } from '@/lib/cn'
import type { Citation } from '@/types'

export function SourceCitation({ citations }: { citations: Citation[] }) {
  const [open, setOpen] = useState<string | null>(null)
  const c = citations.find((x) => x.id === open)
  if (!citations.length) return null
  return (
    <div>
      <h4 className="text-[0.8125rem] font-semibold text-slate-ink">Source citations</h4>
      <ul className="mt-2 flex flex-wrap gap-2">
        {citations.map((x, i) => (
          <li key={x.id} className="max-w-full">
            <button
              type="button"
              aria-expanded={open === x.id}
              onClick={() => setOpen(open === x.id ? null : x.id)}
              className={cn('flex max-w-full items-center gap-2 rounded-full border py-1 pr-3 pl-1 text-[0.8125rem] font-medium transition-colors', open === x.id ? 'border-teal bg-mint' : 'border-line-strong bg-white hover:border-teal/60')}
            >
              <span className="grid size-5.5 shrink-0 place-items-center rounded-full bg-mint text-xs font-bold text-teal-ink">{i + 1}</span>
              <span className="truncate">{x.documentName}</span>
              <span className="shrink-0 text-slate-ink">p. {x.page}</span>
            </button>
          </li>
        ))}
      </ul>
      <AnimatePresence mode="wait">
        {c && (
          <motion.div key={c.id} initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.2 }} className="overflow-hidden">
            <div className="mt-3 rounded-lg bg-mint-soft p-4">
              <p className="font-read text-[0.95rem] leading-relaxed">{c.excerpt}</p>
              <Link to={`/app/library/${c.documentId}?page=${c.page}&passage=${c.id}`} className="mt-2.5 inline-flex items-center gap-1.5 text-sm font-semibold text-teal-deep hover:underline">
                <FileText className="size-4" aria-hidden /> Open page {c.page}
              </Link>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
