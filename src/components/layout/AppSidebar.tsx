import { AnimatePresence, motion } from 'framer-motion'
import { ChevronsUpDown, LogOut, PanelLeftClose, PanelLeftOpen, Settings, UserRound, X } from 'lucide-react'
import { Link, useLocation, useNavigate } from 'react-router'
import { Avatar } from '@/components/ui/Avatar'
import { IconButton } from '@/components/ui/Button'
import { Dropdown } from '@/components/ui/Dropdown'
import { Logo } from '@/components/ui/Logo'
import { useDialogFocus } from '@/components/ui/Modal'
import { useAuth } from '@/context/AuthContext'
import { cn } from '@/lib/cn'
import { isActive, NAV } from './navigation'

function useAccountMenu() {
  const { signOut } = useAuth()
  const navigate = useNavigate()
  return [
    { label: 'Profile', icon: UserRound, onSelect: () => navigate('/app/settings/profile') },
    { label: 'Settings', icon: Settings, onSelect: () => navigate('/app/settings') },
    {
      label: 'Sign out',
      icon: LogOut,
      onSelect: async () => {
        await signOut()
        navigate('/')
      },
    },
  ]
}

function NavList({ collapsed, layoutId, onNavigate }: { collapsed: boolean; layoutId: string; onNavigate?: () => void }) {
  const { pathname } = useLocation()
  return (
    <nav aria-label="Workspace" className="flex-1 px-3 py-2">
      <ul className="grid gap-1">
        {NAV.map(({ label, to, icon: Icon }) => {
          const on = isActive(to, pathname)
          return (
            <li key={to} className="group relative">
              <Link
                to={to}
                onClick={onNavigate}
                aria-current={on ? 'page' : undefined}
                aria-label={collapsed ? label : undefined}
                className={cn(
                  'relative flex h-10.5 items-center gap-3 rounded-md px-3 text-sm font-semibold transition-colors',
                  on ? 'text-teal-ink' : 'text-slate-ink hover:bg-mint-soft hover:text-ink',
                )}
              >
                {on && (
                  <motion.span layoutId={layoutId} className="absolute inset-0 rounded-md bg-mint" transition={{ type: 'spring', stiffness: 420, damping: 36 }}>
                    <span className="absolute top-2.5 bottom-2.5 -left-3 w-1 rounded-r-full bg-teal-deep" />
                  </motion.span>
                )}
                <Icon className="relative size-[1.15rem] shrink-0" aria-hidden />
                {!collapsed && <span className="relative truncate">{label}</span>}
              </Link>
              {collapsed && (
                <span role="tooltip" className="pointer-events-none absolute top-1/2 left-full z-50 ml-3 -translate-x-1 -translate-y-1/2 rounded-sm border bg-white px-2.5 py-1.5 text-[0.8125rem] font-semibold whitespace-nowrap opacity-0 shadow-float transition group-focus-within:translate-x-0 group-focus-within:opacity-100 group-hover:translate-x-0 group-hover:opacity-100">
                  {label}
                </span>
              )}
            </li>
          )
        })}
      </ul>
    </nav>
  )
}

function UserMenu({ collapsed }: { collapsed: boolean }) {
  const { user } = useAuth()
  const items = useAccountMenu()
  if (!user) return null
  return (
    <div className="border-t p-3">
      <Dropdown
        label="Account"
        side="top"
        align="start"
        items={items}
        trigger={(p) => (
          <button type="button" {...p} aria-label={collapsed ? `${user.name}, account menu` : undefined} className={cn('flex w-full items-center gap-3 rounded-md p-1.5 text-left hover:bg-mint-soft', collapsed && 'justify-center')}>
            <Avatar name={user.name} />
            {!collapsed && (
              <>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-semibold">{user.name}</span>
                  <span className="block truncate text-xs text-slate-ink">{user.level}</span>
                </span>
                <ChevronsUpDown className="size-4 text-slate-ink" aria-hidden />
              </>
            )}
          </button>
        )}
      />
    </div>
  )
}

export function AppSidebar({ collapsed, onToggle, drawerOpen, onCloseDrawer }: { collapsed: boolean; onToggle: () => void; drawerOpen: boolean; onCloseDrawer: () => void }) {
  const drawer = useDialogFocus(drawerOpen, onCloseDrawer)
  return (
    <>
      <motion.aside
        initial={false}
        animate={{ width: collapsed ? 68 : 248 }}
        transition={{ type: 'spring', stiffness: 360, damping: 36 }}
        className="sticky top-0 z-40 hidden h-dvh shrink-0 flex-col border-r bg-white/85 md:flex"
      >
        <div className={cn('flex h-17 items-center px-4', collapsed ? 'justify-center' : 'justify-between')}>
          <Link to="/app" aria-label="StudyPilot AI, go to dashboard" className="rounded-md">
            <Logo compact={collapsed} />
          </Link>
          {!collapsed && <IconButton icon={PanelLeftClose} label="Collapse sidebar" size="sm" onClick={onToggle} />}
        </div>
        {collapsed && (
          <div className="flex justify-center pb-1">
            <IconButton icon={PanelLeftOpen} label="Expand sidebar" size="sm" onClick={onToggle} />
          </div>
        )}
        <NavList collapsed={collapsed} layoutId="nav-desktop" />
        <UserMenu collapsed={collapsed} />
      </motion.aside>

      <AnimatePresence>
        {drawerOpen && (
          <motion.div className="fixed inset-0 z-[60] bg-[#17302f]/25 backdrop-blur-[2px] md:hidden" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onCloseDrawer}>
            <motion.div
              ref={drawer}
              role="dialog"
              aria-modal="true"
              aria-label="Navigation"
              tabIndex={-1}
              className="flex h-full w-[284px] max-w-[86vw] flex-col bg-ivory shadow-float"
              initial={{ x: -300 }}
              animate={{ x: 0 }}
              exit={{ x: -300 }}
              transition={{ type: 'spring', stiffness: 380, damping: 38 }}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex h-17 items-center justify-between px-4">
                <Logo />
                <IconButton icon={X} label="Close navigation" onClick={onCloseDrawer} />
              </div>
              <NavList collapsed={false} layoutId="nav-mobile" onNavigate={onCloseDrawer} />
              <UserMenu collapsed={false} />
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  )
}
