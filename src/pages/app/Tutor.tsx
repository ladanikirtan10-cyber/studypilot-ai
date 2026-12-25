import { useQueryClient } from '@tanstack/react-query'
import { AnimatePresence, motion } from 'framer-motion'
import { FileText, Globe2, HelpCircle, History, ListChecks, type LucideIcon, MoreHorizontal, Pencil, Plus, Trash2, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { useNavigate, useParams, useSearchParams } from 'react-router'
import { ChatComposer } from '@/components/chat/ChatComposer'
import { ChatMessage } from '@/components/chat/ChatMessage'
import { DocumentPicker } from '@/components/chat/DocumentPicker'
import { BrainStill } from '@/components/three/BrainStill'
import { Button, IconButton } from '@/components/ui/Button'
import { Dropdown } from '@/components/ui/Dropdown'
import { Input, SearchInput } from '@/components/ui/Field'
import { ConfirmDialog, Modal } from '@/components/ui/Modal'
import { ErrorState, LoadingSkeleton } from '@/components/ui/States'
import { useToast } from '@/context/ToastContext'
import { keys, useConversations, useDocuments } from '@/hooks/queries'
import { useChat } from '@/hooks/useChat'
import { useMediaQuery } from '@/hooks/useMedia'
import { cn } from '@/lib/cn'
import { timeAgo } from '@/lib/date'
import { chatService } from '@/services/chatService'
import { documentService } from '@/services/documentService'
import type { Conversation } from '@/types'

const PROMPTS: { icon: LucideIcon; text: string }[] = [
  { icon: HelpCircle, text: 'Explain a difficult concept' },
  { icon: FileText, text: 'Summarize my uploaded notes' },
  { icon: ListChecks, text: 'Generate practice questions' },
  { icon: Globe2, text: 'Explain with a real-world example' },
]

function HistoryList({ items, current, onOpen, onNew, onRename, onDelete }: { items: Conversation[]; current?: string; onOpen: (id: string) => void; onNew: () => void; onRename: (c: Conversation) => void; onDelete: (c: Conversation) => void }) {
  const [q, setQ] = useState('')
  const shown = items.filter((c) => `${c.title} ${c.messages.map((m) => m.text).join(' ')}`.toLowerCase().includes(q.toLowerCase()))
  return (
    <div className="flex h-full min-h-0 flex-col gap-3 p-3.5">
      <Button icon={Plus} variant="secondary" onClick={onNew}>
        New conversation
      </Button>
      {items.length > 0 && <SearchInput value={q} onChange={setQ} label="Search conversations" />}
      <ul className="-mx-1 min-h-0 flex-1 overflow-y-auto px-1">
        {shown.map((c) => (
          <li key={c.id} className={cn('group flex items-center rounded-md', c.id === current ? 'bg-mint' : 'hover:bg-mint-soft')}>
            <button type="button" aria-current={c.id === current ? 'true' : undefined} onClick={() => onOpen(c.id)} className="min-w-0 flex-1 rounded-md px-3 py-2.5 text-left">
              <span className="block truncate text-sm font-semibold">{c.title}</span>
              <span className="text-xs text-slate-ink">{timeAgo(c.updatedAt)}</span>
            </button>
            <Dropdown
              label={`Options for ${c.title}`}
              items={[
                { label: 'Rename', icon: Pencil, onSelect: () => onRename(c) },
                { label: 'Delete', icon: Trash2, danger: true, onSelect: () => onDelete(c) },
              ]}
              trigger={(p) => <IconButton {...p} size="sm" icon={MoreHorizontal} label={`Options for ${c.title}`} className="mr-1" />}
            />
          </li>
        ))}
        {!shown.length && <li className="px-3 py-8 text-center text-sm text-slate-ink">{q ? `Nothing matches “${q}”.` : 'Your conversations will be listed here.'}</li>}
      </ul>
    </div>
  )
}

export default function Tutor() {
  const { conversationId } = useParams()
  const [params, setParams] = useSearchParams()
  const navigate = useNavigate()
  const qc = useQueryClient()
  const toast = useToast()
  const wide = useMediaQuery('(min-width: 1100px)')
  const { data: conversations, error, refetch, isPending } = useConversations()
  const { data: documents = [] } = useDocuments()
  const { live, send, stop } = useChat()
  const [picker, setPicker] = useState(false)
  const [historyOpen, setHistoryOpen] = useState(false)
  const [draftDocs, setDraftDocs] = useState<string[]>([])
  const [uploading, setUploading] = useState<number | null>(null)
  const [renaming, setRenaming] = useState<Conversation | null>(null)
  const [title, setTitle] = useState('')
  const [deleting, setDeleting] = useState<Conversation | null>(null)
  const scroller = useRef<HTMLDivElement>(null)
  const pinned = useRef(true)

  const conv = conversations?.find((c) => c.id === conversationId)
  const docIds = conv?.documentIds ?? draftDocs
  const chosen = documents.filter((d) => docIds.includes(d.id))
  const streaming = !!live && live.conversationId === conversationId
  const refresh = () => qc.invalidateQueries({ queryKey: keys.conversations })

  const ask = async (text: string, documentIds = docIds) => {
    pinned.current = true
    let id = conv?.id
    if (!id) {
      const c = await chatService.create(documentIds)
      qc.setQueryData<Conversation[]>(keys.conversations, (l) => [c, ...(l ?? [])])
      id = c.id
      navigate(`/app/tutor/${id}`, { replace: true })
    }
    void send(id, text)
  }

  // Deep links: ?ask= starts a question, ?doc= preselects a document.
  const handled = useRef(false)
  useEffect(() => {
    const q = params.get('ask')
    const doc = params.get('doc')
    if ((!q && !doc) || isPending || handled.current) return
    handled.current = true
    setParams({}, { replace: true })
    const ids = doc ? [doc] : []
    setDraftDocs(ids)
    if (q) void ask(q, ids)
  })
  useEffect(() => {
    if (!params.get('ask') && !params.get('doc')) handled.current = false
  }, [params])

  useEffect(() => {
    const el = scroller.current
    if (el && pinned.current && (live || conv?.messages.length)) el.scrollTop = el.scrollHeight
  }, [live, conv?.messages.length])

  const setDocs = async (ids: string[]) => {
    if (!conv) return setDraftDocs(ids)
    await chatService.setDocuments(conv.id, ids)
    void refresh()
  }
  const attach = async (files: File[]) => {
    const added: string[] = []
    for (const f of files) {
      try {
        setUploading(0)
        added.push((await documentService.upload(f, 'My uploads', setUploading)).id)
      } catch (e) {
        toast.error(e instanceof Error ? e.message : `${f.name} could not be uploaded.`)
      }
    }
    setUploading(null)
    if (!added.length) return
    await setDocs([...docIds, ...added])
    void qc.invalidateQueries({ queryKey: keys.documents })
    toast.success('Attached. You can ask about it once it finishes indexing.')
  }

  const history = conversations && (
    <HistoryList
      items={conversations}
      current={conversationId}
      onOpen={(id) => {
        setHistoryOpen(false)
        navigate(`/app/tutor/${id}`)
      }}
      onNew={() => {
        setHistoryOpen(false)
        setDraftDocs([])
        navigate('/app/tutor')
      }}
      onRename={(c) => {
        setRenaming(c)
        setTitle(c.title)
      }}
      onDelete={setDeleting}
    />
  )
  if (error) return <ErrorState error={error} onRetry={refetch} />
  const messages = conv?.messages ?? []
  const lastAsk = [...messages].reverse().find((m) => m.role === 'user')?.text

  return (
    <div className="-my-2 flex h-[calc(100dvh-8.6rem)] min-h-[480px] overflow-hidden rounded-2xl border bg-white/70 shadow-rest">
      {wide && <aside aria-label="Conversation history" className="w-68 shrink-0 border-r bg-white/70">{history ?? <LoadingSkeleton className="m-4 h-40" />}</aside>}
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex h-13 shrink-0 items-center gap-2 border-b bg-white/60 px-3 sm:px-5">
          {!wide && <IconButton icon={History} label="Conversation history" onClick={() => setHistoryOpen(true)} />}
          <h1 className="min-w-0 flex-1 truncate font-semibold">{conv?.title ?? 'New conversation'}</h1>
          {conv && !wide && <IconButton icon={Plus} label="New conversation" onClick={() => navigate('/app/tutor')} />}
        </div>
        <div
          ref={scroller}
          className="min-h-0 flex-1 overflow-y-auto"
          onScroll={(e) => {
            const el = e.currentTarget
            pinned.current = el.scrollHeight - el.scrollTop - el.clientHeight < 80
          }}
        >
          {messages.length || streaming ? (
            <div className="mx-auto grid max-w-3xl gap-6 px-3.5 py-6 sm:px-6" role="log" aria-live="off">
              {messages.map((m, i) => (
                <ChatMessage
                  key={m.id}
                  message={m}
                  isLast={!streaming && i === messages.length - 1}
                  onRegenerate={lastAsk ? () => conv && void send(conv.id, lastAsk, true) : undefined}
                  onFeedback={async (v) => {
                    if (!conv) return
                    await chatService.feedback(conv.id, m.id, v)
                    void refresh()
                  }}
                  onFollowUp={(q) => void ask(q)}
                />
              ))}
              {streaming && <ChatMessage message={live.message} streaming />}
            </div>
          ) : (
            <div className="mx-auto flex min-h-full max-w-2xl flex-col items-center justify-center px-5 py-5 text-center sm:py-8">
              <BrainStill className="h-24 w-auto sm:h-40" />
              <h2 className="mt-3 text-[1.7rem] leading-tight font-bold tracking-[-0.03em]">Your personal AI tutor is ready.</h2>
              <p className="mt-2 text-slate-ink">Ask questions, understand concepts, and learn at your own pace.</p>
              <ul className="mt-5 grid w-full sm:mt-7 gap-2.5 sm:grid-cols-2">
                {PROMPTS.map(({ icon: Icon, text }) => (
                  <li key={text}>
                    <button type="button" onClick={() => void ask(text)} className="flex w-full items-center gap-3 rounded-lg border bg-white px-4 py-3.5 text-left text-sm font-semibold shadow-rest transition-colors hover:border-teal/60 hover:bg-mint-soft">
                      <Icon className="size-4.5 shrink-0 text-teal-deep" aria-hidden />
                      {text}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
        <div className="mx-auto w-full max-w-3xl shrink-0 px-3 pt-1 pb-3 sm:px-6 sm:pb-5">
          <ChatComposer onSend={(t) => void ask(t)} onStop={stop} streaming={!!live} documents={chosen} onPickDocuments={() => setPicker(true)} onRemoveDocument={(id) => void setDocs(docIds.filter((x) => x !== id))} onAttach={(f) => void attach(f)} uploading={uploading} />
        </div>
      </div>

      <AnimatePresence>
        {!wide && historyOpen && (
          <motion.div className="fixed inset-0 z-[55] bg-[#17302f]/25" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setHistoryOpen(false)}>
            <motion.aside aria-label="Conversation history" className="flex h-full w-[300px] max-w-[88vw] flex-col bg-ivory shadow-float" initial={{ x: -310 }} animate={{ x: 0 }} exit={{ x: -310 }} transition={{ type: 'spring', stiffness: 380, damping: 38 }} onClick={(e) => e.stopPropagation()}>
              <div className="flex items-center justify-between px-4 pt-3">
                <span className="font-semibold">Conversations</span>
                <IconButton icon={X} label="Close history" onClick={() => setHistoryOpen(false)} />
              </div>
              <div className="min-h-0 flex-1">{history}</div>
            </motion.aside>
          </motion.div>
        )}
      </AnimatePresence>
      <DocumentPicker open={picker} onClose={() => setPicker(false)} selected={docIds} onSave={(ids) => void setDocs(ids)} />
      <Modal
        open={!!renaming}
        onClose={() => setRenaming(null)}
        title="Rename conversation"
        size="sm"
        footer={
          <Button type="submit" form="rename-chat" disabled={!title.trim()}>
            Save name
          </Button>
        }
      >
        <form
          id="rename-chat"
          onSubmit={async (e) => {
            e.preventDefault()
            if (!renaming || !title.trim()) return
            await chatService.rename(renaming.id, title.trim())
            setRenaming(null)
            void refresh()
          }}
        >
          <Input label="Name" value={title} maxLength={80} onChange={(e) => setTitle(e.target.value)} data-autofocus />
        </form>
      </Modal>
      <ConfirmDialog
        open={!!deleting}
        onClose={() => setDeleting(null)}
        title="Delete this conversation?"
        body={`“${deleting?.title}” and its replies will be removed. This can’t be undone.`}
        confirmLabel="Delete conversation"
        danger
        onConfirm={async () => {
          if (!deleting) return
          await chatService.remove(deleting.id)
          if (deleting.id === conversationId) navigate('/app/tutor')
          setDeleting(null)
          toast.success('Conversation deleted')
          void refresh()
        }}
      />
    </div>
  )
}
