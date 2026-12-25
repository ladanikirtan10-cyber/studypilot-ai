import { afterEach, describe, expect, it, vi } from 'vitest'
import { addDays, today } from '@/lib/date'
import { safeNext } from '@/pages/AuthPage'
import { parseRequest } from './agentService'
import { type ApiError, request, setAccessToken, streamEvents } from './apiClient'
import { MAX_FILE_BYTES, validateFile } from './documentService'

describe('validation', () => {
  it('checks uploads before reading them', () => {
    expect(validateFile({ name: 'a.pdf', size: 10 })).toBeNull()
    expect(validateFile({ name: 'a.docx', size: 10 })).toContain('not supported')
    expect(validateFile({ name: 'a.pdf', size: 0 })).toContain('empty')
    expect(validateFile({ name: 'a.pdf', size: MAX_FILE_BYTES + 1 })).toContain('25 MB')
  })
  it('never redirects outside the workspace after sign-in', () => {
    expect(safeNext('/app/quiz?topic=x')).toBe('/app/quiz?topic=x')
    for (const bad of [null, '//evil.example', 'https://evil.example', '/application', 'javascript:alert(1)']) expect(safeNext(bad)).toBe('/app')
  })
})

describe('agent request', () => {
  it('reads the subject and the date', () => {
    expect(parseRequest('Get me ready for a Data Structures exam in 10 days.')).toEqual({ subject: 'Data Structures', examDate: addDays(today(), 10), dateSource: 'request' })
    expect(parseRequest('ML test in two weeks').examDate).toBe(addDays(today(), 14))
    expect(parseRequest('help me with cooking').subject).toBeNull()
  })
  it('falls back to a deadline in the planner', () => {
    const date = addDays(today(), 9)
    expect(parseRequest('Prepare me for Python', [{ title: 'x', subject: 'Python', date }])).toMatchObject({ examDate: date, dateSource: 'planner' })
  })
})

describe('API client', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
    setAccessToken(null)
  })
  const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status })

  it('maps FastAPI validation errors to fields', async () => {
    vi.stubGlobal('fetch', async () => json({ detail: [{ loc: ['body', 'email'], msg: 'Not an email' }] }, 422))
    await expect(request('/x')).rejects.toMatchObject({ status: 422, fields: { email: 'Not an email' } } satisfies Partial<ApiError>)
  })
  it('refreshes an expired token once, then retries', async () => {
    setAccessToken('old')
    const calls: string[] = []
    vi.stubGlobal('fetch', async (u: string, o: RequestInit) => {
      const auth = (o.headers as Record<string, string> | undefined)?.Authorization
      calls.push(`${new URL(u).pathname.split('/').pop()} ${auth ?? ''}`.trim())
      if (u.endsWith('/auth/refresh')) return json({ accessToken: 'new' })
      return auth === 'Bearer new' ? json({ ok: true }) : json({}, 401)
    })
    expect(await request('/me')).toEqual({ ok: true })
    expect(calls).toEqual(['me Bearer old', 'refresh', 'me Bearer new'])
  })
  it('gives up when the refresh fails', async () => {
    const f = vi.fn(async () => json({}, 401))
    vi.stubGlobal('fetch', f)
    await expect(request('/me')).rejects.toMatchObject({ status: 401 })
    expect(f).toHaveBeenCalledTimes(2)
  })
  it('joins server-sent events that are split across chunks', async () => {
    const enc = new TextEncoder()
    const body = new ReadableStream({
      start(c) {
        for (const s of ['data: {"a"', ':1}\n\ndata: {"a":2}\n', '\ndata: [DONE]\n\n']) c.enqueue(enc.encode(s))
        c.close()
      },
    })
    vi.stubGlobal('fetch', async () => new Response(body))
    const out: unknown[] = []
    for await (const e of streamEvents('/s', {})) out.push(e)
    expect(out).toEqual([{ a: 1 }, { a: 2 }])
  })
})
