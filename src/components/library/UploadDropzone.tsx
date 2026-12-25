import { useQueryClient } from '@tanstack/react-query'
import { AnimatePresence, motion } from 'framer-motion'
import { AlertTriangle, Upload, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Button, IconButton } from '@/components/ui/Button'
import { ProgressBar } from '@/components/ui/Progress'
import { keys } from '@/hooks/queries'
import { cn } from '@/lib/cn'
import { uid } from '@/lib/format'
import { documentService, validateFile } from '@/services/documentService'
import { SUBJECTS } from '@/types'

interface Item {
  id: string
  name: string
  percent: number
  error?: string
}

/** Three sheets in perspective that fan out when a file is over the target. */
function PaperStack({ active }: { active: boolean }) {
  const sheets = [
    { x: -34, r: -16, z: -30, tint: 'from-white to-[#f7ead2]' },
    { x: 34, r: 14, z: -15, tint: 'from-white to-sky' },
    { x: 0, r: -2, z: 10, tint: 'from-white to-mint' },
  ]
  return (
    <div aria-hidden className="relative h-32 w-44 [perspective:700px]">
      <div className="absolute inset-x-6 bottom-0 h-5 rounded-[50%] bg-[#237f78]/15 blur-md" />
      {sheets.map((s, i) => (
        <motion.div
          key={i}
          className={cn('absolute top-1 left-1/2 -ml-9 h-26 w-19 rounded-md rounded-tr-xl border border-white bg-gradient-to-br shadow-lift [transform-style:preserve-3d]', s.tint)}
          initial={false}
          animate={{ x: s.x * (active ? 1.45 : 1), y: active ? -8 : 0, rotateZ: s.r * (active ? 1.25 : 1), rotateX: 16, rotateY: s.r * -0.8, z: s.z }}
          transition={{ type: 'spring', stiffness: 240, damping: 20 }}
        >
          <span className="absolute inset-x-3 top-6 grid gap-1.5">
            <i className="h-1 w-3/4 rounded-full bg-teal/55" />
            <i className="h-1 rounded-full bg-[#cfe0dc]" />
            <i className="h-1 rounded-full bg-[#cfe0dc]" />
            <i className="h-1 w-2/3 rounded-full bg-gold/80" />
          </span>
        </motion.div>
      ))}
    </div>
  )
}

export function UploadDropzone({ focus }: { focus?: boolean }) {
  const qc = useQueryClient()
  const input = useRef<HTMLInputElement>(null)
  const root = useRef<HTMLElement>(null)
  const [over, setOver] = useState(false)
  const [subject, setSubject] = useState<string>(SUBJECTS[0])
  const [items, setItems] = useState<Item[]>([])
  const patch = (id: string, p: Partial<Item>) => setItems((l) => l.map((i) => (i.id === id ? { ...i, ...p } : i)))

  useEffect(() => {
    if (!focus) return
    root.current?.scrollIntoView({ block: 'center' })
    root.current?.querySelector<HTMLElement>('[data-choose]')?.focus()
  }, [focus])

  const add = async (files: File[]) => {
    const batch = files.map((file) => ({ file, id: uid('up'), error: validateFile(file) ?? undefined }))
    setItems((l) => [...batch.map(({ id, file, error }) => ({ id, name: file.name, percent: 0, error })), ...l])
    for (const { file, id, error } of batch) {
      if (error) continue
      try {
        await documentService.upload(file, subject.trim() || 'My uploads', (percent) => patch(id, { percent }))
        await qc.invalidateQueries({ queryKey: keys.documents })
        setItems((l) => l.filter((i) => i.id !== id))
      } catch (e) {
        patch(id, { error: e instanceof Error ? e.message : 'The upload stopped. Try again.' })
      }
    }
  }

  return (
    <section
      ref={root}
      aria-label="Upload documents"
      onDragOver={(e) => {
        e.preventDefault()
        setOver(true)
      }}
      onDragLeave={(e) => !e.currentTarget.contains(e.relatedTarget as Node) && setOver(false)}
      onDrop={(e) => {
        e.preventDefault()
        setOver(false)
        void add([...e.dataTransfer.files])
      }}
      className={cn('rounded-2xl border-2 border-dashed p-6 transition-colors sm:p-8', over ? 'border-teal bg-mint' : 'border-[#b9d9d2] bg-[linear-gradient(120deg,#eef9f6,#fffdf8_60%,#fbf4e8)]')}
    >
      <div className="flex flex-col items-center gap-6 text-center md:flex-row md:text-left">
        <PaperStack active={over} />
        <div className="flex-1">
          <h2 className="text-xl font-semibold tracking-[-0.015em]">{over ? 'Drop to upload' : 'Drag your documents here'}</h2>
          <p className="mt-1 text-slate-ink">PDF, TXT or Markdown, up to 25 MB each. Text is read and indexed so you can ask about it.</p>
        </div>
        <div className="flex w-full flex-col gap-2.5 sm:w-64">
          <label className="text-left text-[0.8125rem] font-semibold">
            Subject
            <input list="upload-subjects" value={subject} maxLength={40} onChange={(e) => setSubject(e.target.value)} className="mt-1.5 h-10 w-full rounded-md border border-line-strong bg-white px-3 text-sm font-normal" />
          </label>
          <datalist id="upload-subjects">
            {SUBJECTS.map((s) => (
              <option key={s} value={s} />
            ))}
          </datalist>
          <input
            ref={input}
            type="file"
            multiple
            hidden
            data-testid="file-input"
            accept=".pdf,.txt,.md,.markdown"
            onChange={(e) => {
              void add([...(e.target.files ?? [])])
              e.target.value = ''
            }}
          />
          <Button icon={Upload} onClick={() => input.current?.click()} data-choose>
            Choose files
          </Button>
        </div>
      </div>
      <AnimatePresence initial={false}>
        {items.map((i) => (
          <motion.div key={i.id} initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
            <div role={i.error ? 'alert' : 'status'} className="mt-3 flex items-center gap-3 rounded-lg border bg-white px-4 py-3 text-sm">
              {i.error ? (
                <>
                  <AlertTriangle className="size-4.5 shrink-0 text-error-ink" aria-hidden />
                  <span className="min-w-0 flex-1 break-words">{i.error}</span>
                  <IconButton icon={X} size="sm" label={`Dismiss ${i.name}`} onClick={() => setItems((l) => l.filter((x) => x.id !== i.id))} />
                </>
              ) : (
                <>
                  <span className="min-w-0 flex-1 truncate font-medium">{i.name}</span>
                  <ProgressBar value={i.percent} label={`Uploading ${i.name}`} className="w-28 sm:w-48" />
                  <span className="w-10 text-right tabular-nums">{i.percent}%</span>
                </>
              )}
            </div>
          </motion.div>
        ))}
      </AnimatePresence>
    </section>
  )
}
