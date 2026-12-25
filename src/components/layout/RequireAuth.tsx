import { Navigate, Outlet, useLocation } from 'react-router'
import { LogoMark } from '@/components/ui/Logo'
import { useAuth } from '@/context/AuthContext'

/** Sends signed-out visitors to sign in, then back to where they were going. */
export function RequireAuth() {
  const { status } = useAuth()
  const { pathname, search } = useLocation()
  if (status === 'loading')
    return (
      <div role="status" aria-label="Loading your workspace" className="grid min-h-dvh place-items-center">
        <LogoMark className="size-12 animate-pulse" />
      </div>
    )
  return status === 'signed-in' ? <Outlet /> : <Navigate to={`/signin?next=${encodeURIComponent(pathname + search)}`} replace />
}
