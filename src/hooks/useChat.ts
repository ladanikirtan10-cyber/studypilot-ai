import { useQueryClient } from '@tanstack/react-query'
import { useCallback, useEffect, useRef, useState } from 'react'
import { useToast } from '@/context/ToastContext'
import { chatService } from '@/services/chatService'
import type { ChatMessage, Conversation } from '@/types'
import { keys } from './queries'

const blank = (): ChatMessage => ({ id: 'streaming', role: 'assistant', createdAt: '', text: '', sections: [], citations: [], followUps: [], feedback: null, engine: 'demo' })

/** Sends messages and exposes the reply while it streams. */
export function useChat() {
  const qc = useQueryClient()
  const toast = useToast()
  const [live, setLive] = useState<{ conversationId: string; message: ChatMessage } | null>(null)
  const ctl = useRef<AbortController | null>(null)
  useEffect(() => () => ctl.current?.abort(), [])

  const send = useCallback(
    async (conversationId: string, text: string, regenerate = false) => {
      if (ctl.current) return
      const c = new AbortController()
      ctl.current = c
      const m = blank()
      setLive({ conversationId, message: { ...m } })
      // Show the question immediately. The service stores the real one.
      qc.setQueryData<Conversation[]>(keys.conversations, (l) =>
        l?.map((x) =>
          x.id !== conversationId
            ? x
            : { ...x, messages: regenerate ? x.messages.slice(0, x.messages.at(-1)?.role === 'assistant' ? -1 : undefined) : [...x.messages, { ...blank(), id: `local_${Date.now()}`, role: 'user', text }] },
        ),
      )
      let last = 0
      try {
        for await (const e of chatService.send(conversationId, text, { signal: c.signal, regenerate })) {
          if (e.type === 'section') m.sections = [...m.sections, { kind: e.kind, markdown: '' }]
          else if (e.type === 'token') {
            if (m.sections.length) m.sections = m.sections.map((s, i) => (i === m.sections.length - 1 ? { ...s, markdown: s.markdown + e.text } : s))
            else m.text += e.text
          }
          // Repaint at most every 40 ms, because markdown parsing is not free.
          const now = performance.now()
          if (e.type !== 'token' || now - last > 40) {
            last = now
            setLive({ conversationId, message: { ...m } })
          }
        }
      } catch (err) {
        if (!(err instanceof DOMException && err.name === 'AbortError')) toast.error(err instanceof Error ? err.message : 'The tutor did not reply. Try again.')
      } finally {
        ctl.current = null
        await qc.invalidateQueries({ queryKey: keys.conversations })
        setLive(null)
      }
    },
    [qc, toast],
  )
  return { live, send, stop: () => ctl.current?.abort() }
}
