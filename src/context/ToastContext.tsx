import { AnimatePresence, motion } from 'framer-motion'
import { AlertTriangle, CheckCircle2, Info, X } from 'lucide-react'
import { createContext, type ReactNode, useCallback, useContext, useMemo, useState } from 'react'

type Kind = 'success' | 'error' | 'info'
interface Toast {
  id: number
  kind: Kind
  message: string
  action?: { label: string; onClick: () => void }
}
type Show = (message: string, action?: Toast['action']) => void
const Ctx = createContext<Record<Kind, Show> | null>(null)
let next = 1

const icons = { success: CheckCircle2, error: AlertTriangle, info: Info }
const tint = { success: 'text-success-ink', error: 'text-error-ink', info: 'text-teal-deep' }

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([])
  const dismiss = useCallback((id: number) => setToasts((t) => t.filter((x) => x.id !== id)), [])
  const api = useMemo(() => {
    const make =
      (kind: Kind): Show =>
      (message, action) => {
        const id = next++
        setToasts((t) => [...t.slice(-2), { id, kind, message, action }])
        setTimeout(() => dismiss(id), action ? 7000 : 4500)
      }
    return { success: make('success'), error: make('error'), info: make('info') }
  }, [dismiss])

  return (
    <Ctx.Provider value={api}>
      {children}
      <div aria-live="polite" className="pointer-events-none fixed inset-x-3 bottom-4 z-[90] flex flex-col items-center gap-2 sm:inset-x-auto sm:right-5 sm:items-end">
        <AnimatePresence>
          {toasts.map((t) => {
            const Icon = icons[t.kind]
            return (
              <motion.div
                key={t.id}
                layout
                initial={{ opacity: 0, y: 14, scale: 0.97 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, scale: 0.96 }}
                transition={{ duration: 0.2 }}
                className="pointer-events-auto flex max-w-sm items-center gap-3 rounded-lg border bg-white py-3 pr-2 pl-4 text-sm font-medium shadow-float"
              >
                <Icon className={`size-4.5 shrink-0 ${tint[t.kind]}`} aria-hidden />
                <span className="min-w-0 flex-1">{t.message}</span>
                {t.action && (
                  <button
                    type="button"
                    className="rounded-sm px-2 py-1 font-semibold text-teal-deep hover:bg-mint-soft"
                    onClick={() => {
                      t.action!.onClick()
                      dismiss(t.id)
                    }}
                  >
                    {t.action.label}
                  </button>
                )}
                <button type="button" aria-label="Dismiss" onClick={() => dismiss(t.id)} className="grid size-7 place-items-center rounded-sm text-slate-ink hover:bg-mint-soft">
                  <X className="size-3.5" aria-hidden />
                </button>
              </motion.div>
            )
          })}
        </AnimatePresence>
      </div>
    </Ctx.Provider>
  )
}

export function useToast() {
  const c = useContext(Ctx)
  if (!c) throw new Error('useToast needs a ToastProvider')
  return c
}
