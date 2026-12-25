import { config } from './config'

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
    /** Field-level messages, keyed by input name, from a FastAPI 422 body. */
    readonly fields: Record<string, string> = {},
  ) {
    super(message)
    this.name = 'ApiError'
  }
}

// The access token lives in memory only. Reloads recover through the
// HttpOnly refresh cookie, so no script can read a long-lived credential.
let accessToken: string | null = null
let onExpired: (() => void) | null = null
let refreshing: Promise<boolean> | null = null

export const setAccessToken = (t: string | null) => {
  accessToken = t
}
export const onSessionExpired = (cb: (() => void) | null) => {
  onExpired = cb
}

interface RequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'
  body?: unknown
  query?: Record<string, string | number | boolean | undefined>
  signal?: AbortSignal
  /** Internal: prevents a refresh loop. */
  retried?: boolean
}

function url(path: string, query?: RequestOptions['query']) {
  const u = new URL(`${config.apiBaseUrl}${path}`, window.location.origin)
  for (const [k, v] of Object.entries(query ?? {})) if (v !== undefined) u.searchParams.set(k, String(v))
  return u.toString()
}

async function toError(res: Response): Promise<ApiError> {
  const body = await res.json().catch(() => null)
  const detail = body?.detail
  if (Array.isArray(detail)) {
    const fields = Object.fromEntries(
      detail.map((d: { loc?: (string | number)[]; msg?: string }) => [String(d.loc?.at(-1) ?? 'form'), d.msg ?? 'Invalid value']),
    )
    return new ApiError('Some fields need attention.', res.status, fields)
  }
  const fallback =
    res.status >= 500 ? 'The server had a problem. Try again in a moment.' : `The request failed (${res.status}).`
  return new ApiError(typeof detail === 'string' ? detail : fallback, res.status)
}

export async function refreshSession(): Promise<boolean> {
  refreshing ??= fetch(url('/auth/refresh'), { method: 'POST', credentials: 'include' })
    .then(async (r) => {
      if (!r.ok) return false
      accessToken = (await r.json()).accessToken
      return true
    })
    .catch(() => false)
    .finally(() => {
      refreshing = null
    })
  return refreshing
}

export async function rawRequest(path: string, o: RequestOptions = {}): Promise<Response> {
  const isForm = o.body instanceof FormData
  let res: Response
  try {
    res = await fetch(url(path, o.query), {
      method: o.method ?? 'GET',
      credentials: 'include',
      signal: o.signal,
      headers: {
        ...(o.body && !isForm ? { 'Content-Type': 'application/json' } : {}),
        ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
      },
      body: isForm ? (o.body as FormData) : o.body === undefined ? undefined : JSON.stringify(o.body),
    })
  } catch (e) {
    if (e instanceof DOMException && e.name === 'AbortError') throw e
    throw new ApiError('Cannot reach the server. Check your connection.', 0)
  }
  if (res.status === 401 && !o.retried && !path.startsWith('/auth/')) {
    if (await refreshSession()) return rawRequest(path, { ...o, retried: true })
    accessToken = null
    onExpired?.()
  }
  if (!res.ok) throw await toError(res)
  return res
}

export async function request<T>(path: string, o?: RequestOptions): Promise<T> {
  const res = await rawRequest(path, o)
  return (res.status === 204 ? undefined : await res.json()) as T
}

/** Reads a text/event-stream response as parsed JSON events. */
export async function* streamEvents<T>(path: string, o: RequestOptions): AsyncGenerator<T> {
  const res = await rawRequest(path, o)
  const reader = res.body!.pipeThrough(new TextDecoderStream()).getReader()
  let buffer = ''
  try {
    for (;;) {
      const { value, done } = await reader.read()
      if (done) return
      buffer += value
      const parts = buffer.split('\n\n')
      buffer = parts.pop() ?? ''
      for (const part of parts) {
        const data = part
          .split('\n')
          .filter((l) => l.startsWith('data:'))
          .map((l) => l.slice(5).trim())
          .join('')
        if (data && data !== '[DONE]') yield JSON.parse(data) as T
      }
    }
  } finally {
    reader.cancel().catch(() => {})
  }
}
