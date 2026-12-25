import { lazy, Suspense } from 'react'
import { Route, Routes } from 'react-router'
import { LogoMark } from '@/components/ui/Logo'

const Landing = lazy(() => import('@/pages/Landing'))
const AuthPage = lazy(() => import('@/pages/AuthPage'))
const Privacy = lazy(() => import('@/pages/Privacy'))
const NotFound = lazy(() => import('@/pages/NotFound'))
const RequireAuth = lazy(() => import('@/components/layout/RequireAuth').then((m) => ({ default: m.RequireAuth })))
const AppShell = lazy(() => import('@/components/layout/AppShell').then((m) => ({ default: m.AppShell })))
const Dashboard = lazy(() => import('@/pages/app/Dashboard'))
const Tutor = lazy(() => import('@/pages/app/Tutor'))
const Library = lazy(() => import('@/pages/app/Library'))
const DocumentView = lazy(() => import('@/pages/app/DocumentView'))
const Notes = lazy(() => import('@/pages/app/Notes'))
const QuizCenter = lazy(() => import('@/pages/app/QuizCenter'))
const Planner = lazy(() => import('@/pages/app/Planner'))
const Analytics = lazy(() => import('@/pages/app/Analytics'))
const Agent = lazy(() => import('@/pages/app/Agent'))
const Settings = lazy(() => import('@/pages/app/Settings'))

export default function App() {
  return (
    <Suspense
      fallback={
        <div role="status" aria-label="Loading" className="grid min-h-dvh place-items-center">
          <LogoMark className="size-12 animate-pulse" />
        </div>
      }
    >
      <Routes>
        <Route index element={<Landing />} />
        <Route path="signin" element={<AuthPage mode="signin" />} />
        <Route path="signup" element={<AuthPage mode="signup" />} />
        <Route path="privacy" element={<Privacy />} />
        <Route path="app" element={<RequireAuth />}>
          <Route element={<AppShell />}>
            <Route index element={<Dashboard />} />
            <Route path="tutor/:conversationId?" element={<Tutor />} />
            <Route path="library" element={<Library />} />
            <Route path="library/:docId" element={<DocumentView />} />
            <Route path="notes" element={<Notes />} />
            <Route path="quiz" element={<QuizCenter />} />
            <Route path="planner" element={<Planner />} />
            <Route path="analytics" element={<Analytics />} />
            <Route path="agent" element={<Agent />} />
            <Route path="settings/:section?" element={<Settings />} />
          </Route>
        </Route>
        <Route path="*" element={<NotFound />} />
      </Routes>
    </Suspense>
  )
}
