import { BarChart3, Bot, CalendarDays, LayoutDashboard, Library, ListChecks, type LucideIcon, MessageCircle, NotebookPen, Settings } from 'lucide-react'

export interface NavItem {
  label: string
  to: string
  icon: LucideIcon
}
export const NAV: NavItem[] = [
  { label: 'Dashboard', to: '/app', icon: LayoutDashboard },
  { label: 'AI Tutor', to: '/app/tutor', icon: MessageCircle },
  { label: 'My Library', to: '/app/library', icon: Library },
  { label: 'Smart Notes', to: '/app/notes', icon: NotebookPen },
  { label: 'Quiz Center', to: '/app/quiz', icon: ListChecks },
  { label: 'Study Planner', to: '/app/planner', icon: CalendarDays },
  { label: 'Learning Analytics', to: '/app/analytics', icon: BarChart3 },
  { label: 'AI Study Agent', to: '/app/agent', icon: Bot },
  { label: 'Settings', to: '/app/settings', icon: Settings },
]
export const isActive = (to: string, path: string) => (to === '/app' ? path === '/app' : path === to || path.startsWith(`${to}/`))
export const currentPage = (path: string) => NAV.find((n) => isActive(n.to, path)) ?? NAV[0]
