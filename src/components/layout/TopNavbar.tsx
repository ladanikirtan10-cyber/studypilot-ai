import { CalendarPlus, ChevronRight, LogOut, Menu, MessageCircle, Plus, Settings, Sparkles, Upload } from 'lucide-react'
import { Link, useLocation, useNavigate } from 'react-router'
import { Avatar } from '@/components/ui/Avatar'
import { Button, IconButton } from '@/components/ui/Button'
import { Dropdown } from '@/components/ui/Dropdown'
import { useAuth } from '@/context/AuthContext'
import { useDocuments } from '@/hooks/queries'
import { GlobalSearch } from './GlobalSearch'
import { currentPage } from './navigation'
import { NotificationPanel } from './NotificationPanel'

export function TopNavbar({ onOpenDrawer }: { onOpenDrawer: () => void }) {
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const { user, signOut } = useAuth()
  const page = currentPage(pathname)
  const docId = pathname.match(/^\/app\/library\/(.+)$/)?.[1]
  const { data: docs } = useDocuments()
  const child = docId ? docs?.find((d) => d.id === docId)?.name : undefined

  return (
    <header className="sticky top-0 z-30 border-b bg-ivory/88 backdrop-blur-md">
      <div className="flex h-17 items-center gap-2 px-3 sm:px-6">
        <IconButton icon={Menu} label="Open navigation" className="md:hidden" onClick={onOpenDrawer} />
        <div className="min-w-0 flex-1">
          <nav aria-label="Breadcrumb" className="hidden text-xs text-slate-ink sm:block">
            <ol className="flex items-center gap-1">
              <li>
                <Link to="/app" className="hover:text-teal-deep">
                  Workspace
                </Link>
              </li>
              <li className="flex min-w-0 items-center gap-1">
                <ChevronRight className="size-3" aria-hidden />
                {child ? (
                  <Link to={page.to} className="hover:text-teal-deep">
                    {page.label}
                  </Link>
                ) : (
                  <span aria-current="page">{page.label}</span>
                )}
              </li>
              {child && (
                <li className="flex min-w-0 items-center gap-1">
                  <ChevronRight className="size-3 shrink-0" aria-hidden />
                  <span aria-current="page" className="truncate">
                    {child}
                  </span>
                </li>
              )}
            </ol>
          </nav>
          <p className="truncate text-lg leading-tight font-semibold tracking-[-0.01em]">{page.label}</p>
        </div>
        <GlobalSearch />
        <NotificationPanel />
        <Dropdown
          label="Quick actions"
          items={[
            { label: 'Ask the tutor', icon: MessageCircle, onSelect: () => navigate('/app/tutor') },
            { label: 'Upload a document', icon: Upload, onSelect: () => navigate('/app/library?upload=1') },
            { label: 'Generate a quiz', icon: Sparkles, onSelect: () => navigate('/app/quiz') },
            { label: 'Add a study task', icon: CalendarPlus, onSelect: () => navigate('/app/planner?new=1') },
          ]}
          trigger={(p) => (
            <Button {...p} icon={Plus} aria-label="New, quick actions" className="max-sm:w-10 max-sm:px-0">
              <span className="max-sm:hidden">New</span>
            </Button>
          )}
        />
        {user && (
          <Dropdown
            label="Account"
            header={
              <>
                <p className="truncate text-sm font-semibold">{user.name}</p>
                <p className="truncate text-xs text-slate-ink">{user.email}</p>
              </>
            }
            items={[
              { label: 'Settings', icon: Settings, onSelect: () => navigate('/app/settings') },
              {
                label: 'Sign out',
                icon: LogOut,
                onSelect: async () => {
                  await signOut()
                  navigate('/')
                },
              },
            ]}
            trigger={(p) => (
              <button type="button" {...p} aria-label="Your account" className="ml-1 rounded-full max-sm:hidden">
                <Avatar name={user.name} />
              </button>
            )}
          />
        )}
      </div>
    </header>
  )
}
