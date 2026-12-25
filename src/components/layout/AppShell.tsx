import { AnimatePresence, motion } from 'framer-motion'
import { FlaskConical } from 'lucide-react'
import { Suspense, useEffect, useState } from 'react'
import { useLocation, useOutlet } from 'react-router'
import { PageSkeleton } from '@/components/ui/States'
import { useSettings } from '@/hooks/queries'
import { useMediaQuery } from '@/hooks/useMedia'
import { config } from '@/services/config'
import { AppSidebar } from './AppSidebar'
import { currentPage } from './navigation'
import { TopNavbar } from './TopNavbar'

/** Mirrors Appearance settings onto <html>, where CSS and the scenes read them. */
function useAppearance() {
  const { data } = useSettings()
  useEffect(() => {
    if (!data) return
    const d = document.documentElement.dataset
    d.text = data.appearance.textSize
    d.motion = data.appearance.reduceMotion ? 'reduced' : 'full'
    d.scene = data.appearance.scenes
  }, [data])
}

export function AppShell() {
  useAppearance()
  const { pathname } = useLocation()
  const outlet = useOutlet()
  const narrow = useMediaQuery('(max-width: 1180px)')
  const [choice, setChoice] = useState<boolean | null>(() => {
    const v = localStorage.getItem('studypilot.sidebar')
    return v === null ? null : v === 'collapsed'
  })
  const [drawer, setDrawer] = useState(false)
  const collapsed = narrow ? choice !== false || !matchMedia('(min-width: 1000px)').matches : (choice ?? false)
  const page = currentPage(pathname)

  useEffect(() => {
    document.title = `${page.label} | StudyPilot AI`
    window.scrollTo(0, 0)
  }, [page.label])

  return (
    <div className="flex min-h-dvh">
      <a href="#main" className="sr-only z-[100] rounded-md bg-teal-deep px-4 py-2 font-semibold text-white focus:not-sr-only focus:fixed focus:top-3 focus:left-3">
        Skip to content
      </a>
      <AppSidebar
        collapsed={collapsed}
        onToggle={() => {
          setChoice(!collapsed)
          localStorage.setItem('studypilot.sidebar', collapsed ? 'expanded' : 'collapsed')
        }}
        drawerOpen={drawer}
        onCloseDrawer={() => setDrawer(false)}
      />
      <div className="flex min-w-0 flex-1 flex-col">
        <TopNavbar onOpenDrawer={() => setDrawer(true)} />
        <main id="main" tabIndex={-1} className="mx-auto w-full max-w-[1360px] flex-1 px-3.5 py-5 outline-none sm:px-6 sm:py-7">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div key={page.to} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.18 }}>
              <Suspense fallback={<PageSkeleton />}>{outlet}</Suspense>
            </motion.div>
          </AnimatePresence>
        </main>
        {config.useMocks && (
          <p className="flex items-center justify-center gap-2 px-4 pb-4 text-center text-xs text-slate-ink">
            <FlaskConical className="size-3.5 shrink-0" aria-hidden />
            Demo mode. Sample data and rule-based replies, stored only in this browser.
          </p>
        )}
      </div>
    </div>
  )
}
