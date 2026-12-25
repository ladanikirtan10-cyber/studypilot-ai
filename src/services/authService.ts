import type { AuthSession, SignInInput, SignUpInput, User } from '@/types'
import { ApiError, refreshSession, request, setAccessToken } from './apiClient'
import { pick } from './config'
import { DEMO_USER } from './mock/seed/user'
import { wait } from './mock/latency'

export interface AuthService {
  /** Resolves the current session on page load, or null when signed out. */
  restore(): Promise<User | null>
  signIn(input: SignInInput): Promise<User>
  signUp(input: SignUpInput): Promise<User>
  signInDemo(): Promise<User>
  updateProfile(patch: Partial<Omit<User, 'id'>>): Promise<User>
  changePassword(current: string, next: string): Promise<void>
  deleteAccount(): Promise<void>
  signOut(): Promise<void>
}

const accept = (s: AuthSession) => {
  setAccessToken(s.accessToken)
  return s.user
}

const live: AuthService = {
  async restore() {
    if (!(await refreshSession())) return null
    return request<User>('/auth/me')
  },
  signIn: async (body) => accept(await request<AuthSession>('/auth/login', { method: 'POST', body })),
  signUp: async (body) => accept(await request<AuthSession>('/auth/register', { method: 'POST', body })),
  signInDemo: async () => accept(await request<AuthSession>('/auth/demo', { method: 'POST' })),
  updateProfile: (body) => request<User>('/auth/me', { method: 'PATCH', body }),
  changePassword: (current, next) => request('/auth/password', { method: 'POST', body: { current, next } }),
  async deleteAccount() {
    await request('/auth/me', { method: 'DELETE' })
    setAccessToken(null)
  },
  async signOut() {
    await request('/auth/logout', { method: 'POST' }).catch(() => undefined)
    setAccessToken(null)
  },
}

/**
 * Demo accounts exist only in this browser. No password is ever stored or
 * checked, and the UI says so wherever one is requested.
 */
const KEY = 'studypilot.session'
const save = (u: User) => {
  localStorage.setItem(KEY, JSON.stringify(u))
  return u
}
const load = (): User | null => {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? 'null')
  } catch {
    return null
  }
}
const nameFrom = (email: string) =>
  email
    .split('@')[0]
    .split(/[._-]+/)
    .filter(Boolean)
    .map((p) => p[0].toUpperCase() + p.slice(1))
    .join(' ')

const mock: AuthService = {
  restore: async () => load(),
  async signIn({ email }) {
    await wait(450)
    const known = load()
    if (known?.email === email) return known
    return save({ ...DEMO_USER, id: 'user_local', email, name: nameFrom(email) || 'Student', institution: '' })
  },
  async signUp({ email, name }) {
    await wait(550)
    return save({ ...DEMO_USER, id: 'user_local', email, name, institution: '' })
  },
  async signInDemo() {
    await wait(250)
    return save(load() ?? DEMO_USER)
  },
  async updateProfile(patch) {
    await wait(300)
    const u = load()
    if (!u) throw new ApiError('Sign in again to edit your profile.', 401)
    return save({ ...u, ...patch })
  },
  changePassword: () => wait(400),
  async deleteAccount() {
    await wait(300)
    localStorage.removeItem(KEY)
  },
  async signOut() {
    localStorage.removeItem(KEY)
  },
}

export const authService = pick(live, mock)
