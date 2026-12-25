import { useQuery } from '@tanstack/react-query'
import { AnimatePresence, motion } from 'framer-motion'
import { CalendarDays, FileText, LayoutDashboard, Lightbulb, type LucideIcon, MessageCircle, Search } from 'lucide-react'
import { useEffect, useId, useState } from 'react'
import { createPortal } from 'react-dom'
import { useNavigate } from 'react-router'
import { useDialogFocus } from '@/components/ui/Modal'
import { cn } from '@/lib/cn'
import { searchService } from '@/services/searchService'
import type { SearchHit } from '@/types'

const ICONS: Record<SearchHit['group'], LucideIcon> = { Pages: LayoutDashboard, Documents: FileText, Concepts: Lightbulb, Conversations: MessageCircle, Tasks: CalendarDays }

function Palette({ onClose }: { onClose: () => void }) {
  const [q, setQ] = useState('')
  const [active, setActive] = useState(0)
  const navigate = useNavigate()
  const ref = useDialogFocus(true, onClose)
  const list = useId()
  const { data = [] } = useQuery({ queryKey: ['search', q], queryFn: () => searchService.search(q), staleTime: 0, placeholderData: (p) => p })
  const go = (h?: SearchHit) => {
    if (!h) return
    onClose()
    navigate(h.to)
  }
  useEffect(() => {
    document.getElementById(`${list}-${active}`)?.scrollIntoView({ block: 'nearest' })
  }, [active, list])

  return (
    <motion.div className="fixed inset-0 z-[80] bg-[#17302f]/25 p-3 pt-[10vh] backdrop-blur-[3px]" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.14 }} onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <motion.div ref={ref} role="dialog" aria-modal="true" aria-label="Search" className="mx-auto max-w-xl overflow-hidden rounded-xl bg-white shadow-float" initial={{ y: -10, scale: 0.98 }} animate={{ y: 0, scale: 1 }} exit={{ y: -6, opacity: 0 }}>
        <div className="flex items-center gap-3 border-b px-4">
          <Search className="size-4.5 text-slate-ink" aria-hidden />
          <input
            data-autofocus
            role="combobox"
            aria-expanded
            aria-controls={list}
            aria-activedescendant={data.length ? `${list}-${active}` : undefined}
            aria-label="Search everything"
            placeholder="Search documents, concepts, chats and tasks"
            className="h-14 w-full bg-transparent text-base outline-none placeholder:text-slate"
            value={q}
            onChange={(e) => {
              setQ(e.target.value)
              setActive(0)
            }}
            onKeyDown={(e) => {
              if (e.key === 'ArrowDown') {
                e.preventDefault()
                setActive((a) => Math.min(a + 1, data.length - 1))
              } else if (e.key === 'ArrowUp') {
                e.preventDefault()
                setActive((a) => Math.max(a - 1, 0))
              } else if (e.key === 'Enter') go(data[active])
            }}
          />
        </div>
        <div id={list} role="listbox" aria-label="Results" className="max-h-[52vh] overflow-y-auto p-2">
          {data.map((h, i) => {
            const Icon = ICONS[h.group]
            return (
              <div key={`${h.group}${h.id}`}>
                {(i === 0 || data[i - 1].group !== h.group) && <p className="px-3 pt-2.5 pb-1 text-xs font-semibold text-slate-ink">{h.group}</p>}
                <div
                  id={`${list}-${i}`}
                  role="option"
                  aria-selected={i === active}
                  onMouseMove={() => setActive(i)}
                  onClick={() => go(h)}
                  className={cn('flex cursor-pointer items-center gap-3 rounded-md px-3 py-2', i === active && 'bg-mint-soft')}
                >
                  <Icon className="size-4 shrink-0 text-teal-deep" aria-hidden />
                  <span className="min-w-0 flex-1 truncate text-sm font-semibold">{h.title}</span>
                  <span className="max-w-[45%] truncate text-xs text-slate-ink">{h.detail}</span>
                </div>
              </div>
            )
          })}
          {!data.length && <p className="px-4 py-9 text-center text-sm text-slate-ink">Nothing matches “{q}”. Try a topic, a file name or a page.</p>}
        </div>
      </motion.div>
    </motion.div>
  )
}

export function GlobalSearch() {
  const [open, setOpen] = useState(false)
  useEffect(() => {
    const on = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setOpen((o) => !o)
      }
    }
    window.addEventListener('keydown', on)
    return () => window.removeEventListener('keydown', on)
  }, [])
  const shortcut = /Mac|iPhone|iPad/.test(navigator.userAgent) ? '⌘K' : 'Ctrl K'
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className="flex h-10 items-center gap-2.5 rounded-md text-sm text-slate-ink transition-colors max-lg:w-10 max-lg:justify-center max-lg:hover:bg-mint-soft lg:w-64 lg:border lg:border-line-strong lg:bg-white lg:px-3 lg:hover:border-teal/60">
        <Search className="size-4 shrink-0" aria-hidden />
        <span className="flex-1 text-left max-lg:sr-only">Search</span>
        <kbd aria-hidden className="rounded-xs border bg-ivory px-1.5 py-0.5 font-sans text-[0.6875rem] font-semibold max-lg:hidden">{shortcut}</kbd>
      </button>
      {createPortal(<AnimatePresence>{open && <Palette onClose={() => setOpen(false)} />}</AnimatePresence>, document.body)}
    </>
  )
}
