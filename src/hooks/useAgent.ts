import { useQueryClient } from '@tanstack/react-query'
import { useCallback, useEffect, useRef, useState } from 'react'
import { useToast } from '@/context/ToastContext'
import { agentService } from '@/services/agentService'
import type { AgentRun } from '@/types'
import { keys } from './queries'

/** Holds the run on screen and applies each snapshot the agent sends. */
export function useAgent() {
  const qc = useQueryClient()
  const toast = useToast()
  const [run, setRun] = useState<AgentRun | null>(null)
  const [busy, setBusy] = useState(false)
  const ctl = useRef<AbortController | null>(null)
  useEffect(() => () => ctl.current?.abort(), [])

  const consume = useCallback(
    async (make: (s: AbortSignal) => AsyncGenerator<AgentRun>) => {
      if (ctl.current) return
      const c = new AbortController()
      ctl.current = c
      setBusy(true)
      try {
        for await (const r of make(c.signal)) setRun(r)
      } catch (e) {
        if (!c.signal.aborted) toast.error(e instanceof Error ? e.message : 'The agent stopped responding. Try again.')
      } finally {
        ctl.current = null
        setBusy(false)
        for (const k of [keys.runs, keys.tasks, keys.notifications]) void qc.invalidateQueries({ queryKey: k })
      }
    },
    [qc, toast],
  )
  return {
    run,
    busy,
    show: setRun,
    start: (text: string) => consume((s) => agentService.run(text, s)),
    decide: (id: string, approve: boolean) => consume((s) => agentService.decide(id, approve, s)),
    stop: () => ctl.current?.abort(),
  }
}
