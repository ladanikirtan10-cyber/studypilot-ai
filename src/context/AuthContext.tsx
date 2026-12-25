import { useQueryClient } from '@tanstack/react-query'
import { createContext, type ReactNode, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { onSessionExpired } from '@/services/apiClient'
import { authService } from '@/services/authService'
import type { SignInInput, SignUpInput, User } from '@/types'

interface AuthValue {
  user: User | null
  status: 'loading' | 'signed-in' | 'signed-out'
  signIn: (i: SignInInput) => Promise<void>
  signUp: (i: SignUpInput) => Promise<void>
  signInDemo: () => Promise<void>
  signOut: () => Promise<void>
  updateProfile: (p: Partial<Omit<User, 'id'>>) => Promise<void>
  deleteAccount: () => Promise<void>
}
const Ctx = createContext<AuthValue | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [ready, setReady] = useState(false)
  const qc = useQueryClient()

  useEffect(() => {
    authService
      .restore()
      .then(setUser, () => setUser(null))
      .finally(() => setReady(true))
    onSessionExpired(() => setUser(null))
    return () => onSessionExpired(null)
  }, [])

  const leave = useCallback(() => {
    setUser(null)
    qc.clear()
  }, [qc])

  const value = useMemo<AuthValue>(
    () => ({
      user,
      status: !ready ? 'loading' : user ? 'signed-in' : 'signed-out',
      signIn: async (i) => setUser(await authService.signIn(i)),
      signUp: async (i) => setUser(await authService.signUp(i)),
      signInDemo: async () => setUser(await authService.signInDemo()),
      updateProfile: async (p) => setUser(await authService.updateProfile(p)),
      signOut: async () => {
        await authService.signOut()
        leave()
      },
      deleteAccount: async () => {
        await authService.deleteAccount()
        leave()
      },
    }),
    [user, ready, leave],
  )
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useAuth() {
  const c = useContext(Ctx)
  if (!c) throw new Error('useAuth needs an AuthProvider')
  return c
}
