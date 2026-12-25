const base = (import.meta.env.VITE_API_BASE_URL as string | undefined)?.trim().replace(/\/$/, '') ?? ''
const wantsMocks = (import.meta.env.VITE_USE_MOCKS as string | undefined) !== 'false'

export const config = {
  apiBaseUrl: base,
  /** Mocks stay on unless they are switched off *and* a backend URL is set. */
  useMocks: wantsMocks || !base,
}

/** Picks the live FastAPI client or the in-browser demo for one service. */
export const pick = <T,>(live: T, mock: T): T => (config.useMocks ? mock : live)
