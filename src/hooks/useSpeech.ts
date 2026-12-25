import { useCallback, useEffect, useRef, useState } from 'react'

interface Recognition extends EventTarget {
  lang: string
  interimResults: boolean
  continuous: boolean
  start(): void
  stop(): void
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null
  onerror: ((e: { error: string }) => void) | null
  onend: (() => void) | null
}
type Ctor = new () => Recognition

const getCtor = (): Ctor | undefined => {
  const w = window as unknown as { SpeechRecognition?: Ctor; webkitSpeechRecognition?: Ctor }
  return w.SpeechRecognition ?? w.webkitSpeechRecognition
}

/** Dictation through the browser's own speech service, where it has one. */
export function useSpeech(onText: (t: string) => void, onError: (m: string) => void) {
  const [listening, setListening] = useState(false)
  const rec = useRef<Recognition | null>(null)
  useEffect(() => () => rec.current?.stop(), [])
  const toggle = useCallback(() => {
    if (rec.current) {
      rec.current.stop()
      return
    }
    const C = getCtor()
    if (!C) return onError('Voice input isn’t available in this browser. Chrome, Edge and Safari support it.')
    const r = new C()
    r.lang = navigator.language
    r.interimResults = true
    r.continuous = false
    r.onresult = (e) => onText(Array.from(e.results, (x) => x[0].transcript).join(' '))
    r.onerror = (e) => onError(e.error === 'not-allowed' ? 'Microphone access is blocked. Allow it in your browser’s site settings.' : e.error === 'no-speech' ? 'No speech was heard. Try again.' : 'Voice input stopped working. Try again.')
    r.onend = () => {
      rec.current = null
      setListening(false)
    }
    rec.current = r
    setListening(true)
    r.start()
  }, [onText, onError])
  return { listening, toggle }
}
