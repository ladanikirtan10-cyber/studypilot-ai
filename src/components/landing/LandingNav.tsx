import { AnimatePresence, motion } from 'framer-motion'
import { Menu, X } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'
import { ButtonLink, IconButton } from '@/components/ui/Button'
import { Logo } from '@/components/ui/Logo'

const LINKS = [
  ['Features', '#features'],
  ['Knowledge Graph', '#knowledge-graph'],
  ['Study Tools', '#study-tools'],
  ['Flashcards', '#flashcards'],
  ['Pricing', '#pricing'],
] as const

export function LandingNav() {
  const [open, setOpen] = useState(false)
  return (
    <header className="fixed inset-x-0 top-0 z-50 px-3 pt-3 sm:px-6 sm:pt-5">
      <nav aria-label="Main" className="glass mx-auto max-w-[1120px] rounded-xl shadow-float">
        <div className="flex h-15 items-center justify-between gap-4 pr-2.5 pl-4">
          <Link to="/" aria-label="StudyPilot AI home" className="rounded-md">
            <Logo />
          </Link>
          <ul className="hidden items-center gap-1 lg:flex">
            {LINKS.map(([label, href]) => (
              <li key={href}>
                <a
                  href={href}
                  className="group relative block rounded-md px-3 py-2 text-sm font-medium text-ink/85 transition-colors hover:text-teal-ink"
                >
                  {label}
                  <span className="absolute inset-x-3 bottom-1 h-0.5 origin-left scale-x-0 rounded-full bg-teal transition-transform duration-300 group-hover:scale-x-100" />
                </a>
              </li>
            ))}
          </ul>
          <div className="flex items-center gap-2">
            <ButtonLink to="/signin" variant="secondary" className="max-sm:hidden">
              Sign In
            </ButtonLink>
            <ButtonLink to="/signup" className="max-[380px]:hidden">Try for Free</ButtonLink>
            <IconButton
              icon={open ? X : Menu}
              label={open ? 'Close menu' : 'Open menu'}
              aria-expanded={open}
              className="lg:hidden"
              onClick={() => setOpen((o) => !o)}
            />
          </div>
        </div>
        <AnimatePresence>
          {open && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.22 }}
              className="overflow-hidden lg:hidden"
            >
              <ul className="border-t p-2.5">
                {LINKS.map(([label, href]) => (
                  <li key={href}>
                    <a href={href} onClick={() => setOpen(false)} className="block rounded-md px-3 py-2.5 font-medium hover:bg-mint-soft">
                      {label}
                    </a>
                  </li>
                ))}
                <li className="mt-2 grid grid-cols-2 gap-2">
                  <ButtonLink to="/signin" variant="secondary">
                    Sign In
                  </ButtonLink>
                  <ButtonLink to="/signup">Try for Free</ButtonLink>
                </li>
              </ul>
            </motion.div>
          )}
        </AnimatePresence>
      </nav>
    </header>
  )
}
