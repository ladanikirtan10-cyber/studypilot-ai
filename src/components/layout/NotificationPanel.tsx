import { useQueryClient } from '@tanstack/react-query'
import { AnimatePresence, motion } from 'framer-motion'
import { Bell, CalendarCheck, FileCheck2, Layers, Lightbulb, ListChecks, type LucideIcon } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router'
import { keys, useNotifications } from '@/hooks/queries'
import { cn } from '@/lib/cn'
import { timeAgo } from '@/lib/date'
import { settingsService } from '@/services/settingsService'
import type { AppNotification } from '@/types'

const ICONS: Record<AppNotification['kind'], LucideIcon> = { revision: Layers, document: FileCheck2, quiz: ListChecks, plan: CalendarCheck, insight: Lightbulb }

export function NotificationPanel() {
  const [open, setOpen] = useState(false)
  const root = useRef<HTMLDivElement>(null)
  const { data = [] } = useNotifications()
  const qc = useQueryClient()
  const navigate = useNavigate()
  const unread = data.filter((n) => !n.read).length
  const read = async (id: string) => {
    await settingsService.markRead(id)
    void qc.invalidateQueries({ queryKey: keys.notifications })
  }
  useEffect(() => {
    if (!open) return
    const away = (e: PointerEvent) => !root.current?.contains(e.target as Node) && setOpen(false)
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    document.addEventListener('pointerdown', away)
    document.addEventListener('keydown', esc)
    return () => {
      document.removeEventListener('pointerdown', away)
      document.removeEventListener('keydown', esc)
    }
  }, [open])

  return (
    <div ref={root} className="relative">
      <button type="button" aria-expanded={open} aria-label={unread ? `Notifications, ${unread} unread` : 'Notifications'} onClick={() => setOpen((o) => !o)} className="relative grid size-10 place-items-center rounded-md text-slate-ink hover:bg-mint-soft hover:text-teal-ink">
        <Bell className="size-[1.15rem]" aria-hidden />
        {unread > 0 && <span className="absolute top-1.5 right-1.5 grid size-4 place-items-center rounded-full bg-error-ink text-[0.625rem] font-bold text-white">{unread}</span>}
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -6, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, scale: 0.98 }}
            transition={{ duration: 0.15 }}
            role="region"
            aria-label="Notifications"
            className="absolute top-full right-0 z-50 mt-2 w-[min(23rem,calc(100vw-1.5rem))] rounded-xl border bg-white shadow-float max-sm:fixed max-sm:inset-x-3 max-sm:top-16 max-sm:w-auto"
          >
            <div className="flex items-center justify-between border-b px-4 py-3">
              <h2 className="font-semibold">Notifications</h2>
              {unread > 0 && (
                <button type="button" onClick={() => read('all')} className="text-[0.8125rem] font-semibold text-teal-deep hover:underline">
                  Mark all read
                </button>
              )}
            </div>
            <ul className="max-h-96 overflow-y-auto p-1.5">
              {data.map((n) => {
                const Icon = ICONS[n.kind]
                return (
                  <li key={n.id}>
                    <button
                      type="button"
                      onClick={() => {
                        void read(n.id)
                        setOpen(false)
                        navigate(n.to)
                      }}
                      className="flex w-full gap-3 rounded-lg p-2.5 text-left hover:bg-mint-soft"
                    >
                      <span className={cn('grid size-9 shrink-0 place-items-center rounded-md', n.read ? 'bg-ivory text-slate-ink' : 'bg-mint text-teal-ink')}>
                        <Icon className="size-4" aria-hidden />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="flex items-baseline justify-between gap-2">
                          <span className={cn('truncate text-sm', n.read ? 'font-medium' : 'font-semibold')}>{n.title}</span>
                          <span className="shrink-0 text-xs text-slate-ink">{timeAgo(n.createdAt)}</span>
                        </span>
                        <span className="line-clamp-2 text-[0.8125rem] text-slate-ink">{n.body}</span>
                      </span>
                    </button>
                  </li>
                )
              })}
              {!data.length && <li className="px-4 py-8 text-center text-sm text-slate-ink">You’re all caught up. Reminders and results will show here.</li>}
            </ul>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
