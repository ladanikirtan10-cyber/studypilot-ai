import { AnimatePresence, motion } from 'framer-motion'
import type { LucideIcon } from 'lucide-react'
import { type ReactNode, useEffect, useId, useRef, useState } from 'react'
import { cn } from '@/lib/cn'

export interface MenuItem {
  label: string
  icon?: LucideIcon
  onSelect: () => void
  danger?: boolean
  disabled?: boolean
}

/** Menu button with arrow-key navigation, Escape and outside-click dismissal. */
export function Dropdown({
  trigger,
  items,
  header,
  align = 'end',
  side = 'bottom',
  label,
}: {
  trigger: (p: {
    onClick: () => void
    'aria-expanded': boolean
    'aria-haspopup': 'menu'
    'aria-controls': string
  }) => ReactNode
  items: MenuItem[]
  header?: ReactNode
  align?: 'start' | 'end'
  side?: 'bottom' | 'top'
  label: string
}) {
  const [open, setOpen] = useState(false)
  const root = useRef<HTMLDivElement>(null)
  const menu = useRef<HTMLDivElement>(null)
  const id = useId()

  useEffect(() => {
    if (!open) return
    menu.current?.querySelector<HTMLElement>('[role=menuitem]:not([disabled])')?.focus()
    const away = (e: PointerEvent) => !root.current?.contains(e.target as Node) && setOpen(false)
    document.addEventListener('pointerdown', away)
    return () => document.removeEventListener('pointerdown', away)
  }, [open])

  const onKey = (e: React.KeyboardEvent) => {
    if (!open) return
    if (e.key === 'Escape') {
      e.stopPropagation()
      setOpen(false)
      root.current?.querySelector<HTMLElement>('[aria-haspopup]')?.focus()
    }
    const step = { ArrowDown: 1, ArrowUp: -1 }[e.key]
    if (!step) return
    e.preventDefault()
    const els = [...(menu.current?.querySelectorAll<HTMLElement>('[role=menuitem]:not([disabled])') ?? [])]
    const i = els.indexOf(document.activeElement as HTMLElement)
    els[(i + step + els.length) % els.length]?.focus()
  }

  return (
    <div ref={root} className="relative" onKeyDown={onKey}>
      {trigger({ onClick: () => setOpen((o) => !o), 'aria-expanded': open, 'aria-haspopup': 'menu', 'aria-controls': id })}
      <AnimatePresence>
        {open && (
          <motion.div
            ref={menu}
            id={id}
            role="menu"
            aria-label={label}
            initial={{ opacity: 0, scale: 0.96, y: side === 'bottom' ? -6 : 6 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97 }}
            transition={{ duration: 0.14 }}
            className={cn(
              'absolute z-50 min-w-52 rounded-lg border bg-white p-1.5 shadow-float',
              align === 'end' ? 'right-0' : 'left-0',
              side === 'bottom' ? 'top-full mt-2' : 'bottom-full mb-2',
            )}
          >
            {header && <div className="mb-1 border-b px-2.5 pt-1.5 pb-2.5">{header}</div>}
            {items.map(({ label: l, icon: Icon, onSelect, danger, disabled }) => (
              <button
                key={l}
                type="button"
                role="menuitem"
                disabled={disabled}
                onClick={() => {
                  setOpen(false)
                  onSelect()
                }}
                className={cn(
                  'flex w-full items-center gap-2.5 rounded-sm px-2.5 py-2 text-left text-sm font-medium outline-none disabled:opacity-45',
                  danger
                    ? 'text-error-ink hover:bg-error-soft focus:bg-error-soft'
                    : 'hover:bg-mint-soft focus:bg-mint-soft',
                )}
              >
                {Icon && <Icon className="size-4 shrink-0 opacity-75" aria-hidden />}
                {l}
              </button>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
