import { ArrowUp, Library, Mic, Paperclip, Square, X } from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { IconButton } from '@/components/ui/Button'
import { useToast } from '@/context/ToastContext'
import { useSpeech } from '@/hooks/useSpeech'
import { cn } from '@/lib/cn'
import type { StudyDocument } from '@/types'

interface Props {
  onSend: (text: string) => void
  onStop: () => void
  streaming: boolean
  documents: StudyDocument[]
  onPickDocuments: () => void
  onRemoveDocument: (id: string) => void
  onAttach: (files: File[]) => void
  uploading: number | null
}

export function ChatComposer({ onSend, onStop, streaming, documents, onPickDocuments, onRemoveDocument, onAttach, uploading }: Props) {
  const [text, setText] = useState('')
  const area = useRef<HTMLTextAreaElement>(null)
  const file = useRef<HTMLInputElement>(null)
  const before = useRef('')
  const toast = useToast()
  const { listening, toggle } = useSpeech(
    useCallback((t: string) => setText(`${before.current}${before.current ? ' ' : ''}${t}`), []),
    useCallback((m: string) => toast.info(m), [toast]),
  )
  useEffect(() => {
    const el = area.current
    if (!el) return
    el.style.height = 'auto'
    el.style.height = `${Math.min(el.scrollHeight, 180)}px`
  }, [text])
  const send = () => {
    if (!text.trim() || streaming) return
    onSend(text.trim())
    setText('')
  }
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        send()
      }}
      className="rounded-xl border border-line-strong bg-white p-2.5 shadow-lift transition-colors focus-within:border-teal-deep/60"
    >
      <div className="flex flex-wrap items-center gap-1.5 px-1 pb-1.5">
        <button type="button" onClick={onPickDocuments} className="flex items-center gap-1.5 rounded-full bg-mint px-2.5 py-1 text-xs font-semibold text-teal-ink hover:bg-[#cbeee4]">
          <Library className="size-3.5" aria-hidden />
          {documents.length ? 'Change documents' : 'Using whole library'}
        </button>
        {documents.map((d) => (
          <span key={d.id} className="flex max-w-56 items-center gap-1 rounded-full border bg-ivory py-0.5 pr-0.5 pl-2.5 text-xs font-medium">
            <span className="truncate">{d.name}</span>
            <button type="button" aria-label={`Remove ${d.name}`} onClick={() => onRemoveDocument(d.id)} className="grid size-5 shrink-0 place-items-center rounded-full hover:bg-mint">
              <X className="size-3" aria-hidden />
            </button>
          </span>
        ))}
        {uploading !== null && (
          <span role="status" className="text-xs font-medium text-slate-ink">
            Uploading {uploading}%
          </span>
        )}
      </div>
      <textarea
        ref={area}
        rows={1}
        value={text}
        aria-label="Ask the tutor"
        placeholder={listening ? 'Listening…' : 'Ask a question about your material'}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
            e.preventDefault()
            send()
          }
        }}
        className="block max-h-44 w-full resize-none bg-transparent px-2 py-1.5 text-base outline-none placeholder:text-slate sm:text-[0.9375rem]"
      />
      <div className="flex items-center gap-1">
        <input
          ref={file}
          type="file"
          hidden
          multiple
          accept=".pdf,.txt,.md,.markdown"
          onChange={(e) => {
            onAttach([...(e.target.files ?? [])])
            e.target.value = ''
          }}
        />
        <IconButton icon={Paperclip} label="Attach a file" onClick={() => file.current?.click()} />
        <IconButton
          icon={Mic}
          label={listening ? 'Stop voice input' : 'Voice input'}
          aria-pressed={listening}
          active={listening}
          className={cn(listening && 'animate-pulse')}
          onClick={() => {
            before.current = text
            toggle()
          }}
        />
        <span className="ml-auto pr-1.5 text-xs text-slate-ink max-sm:hidden">Shift + Enter for a new line</span>
        {streaming ? (
          <button type="button" onClick={onStop} aria-label="Stop reply" className="ml-auto grid size-10 place-items-center rounded-md bg-ink text-white sm:ml-0">
            <Square className="size-4 fill-current" aria-hidden />
          </button>
        ) : (
          <button type="submit" disabled={!text.trim()} aria-label="Send" className="ml-auto grid size-10 place-items-center rounded-md bg-teal-deep text-white shadow-key transition-colors hover:bg-teal-ink disabled:bg-[#cfd9d6] disabled:shadow-none sm:ml-0">
            <ArrowUp className="size-5" aria-hidden />
          </button>
        )}
      </div>
    </form>
  )
}
