import { Trash2 } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Button } from '@/components/ui/Button'
import { Input, Select, Switch } from '@/components/ui/Field'
import { Modal } from '@/components/ui/Modal'
import { useTaskActions } from '@/hooks/queries'
import { useToast } from '@/context/ToastContext'
import { type ISODate, fmt } from '@/lib/date'
import { type StudyTask, SUBJECTS, type TaskInput, type TaskKind } from '@/types'
import { KINDS } from './kinds'

const blank = (date: ISODate): TaskInput => ({ title: '', subject: SUBJECTS[0], kind: 'study', date, time: '17:00', minutes: 45, done: false, remind: true })

export function TaskModal({ open, onClose, task, date }: { open: boolean; onClose: () => void; task: StudyTask | null; date: ISODate }) {
  const { create, update, remove } = useTaskActions()
  const toast = useToast()
  const [f, setF] = useState<TaskInput>(blank(date))
  const [errors, setErrors] = useState<Record<string, string>>({})
  useEffect(() => {
    if (!open) return
    setErrors({})
    if (task) {
      const { id: _id, ...rest } = task
      setF(rest)
    } else setF(blank(date))
  }, [open, task, date])
  const set = (p: Partial<TaskInput>) => setF((x) => ({ ...x, ...p }))

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    const x: Record<string, string> = {}
    if (!f.title.trim()) x.title = 'Say what you will work on.'
    if (!f.date) x.date = 'Choose a date.'
    if (!f.time) x.time = 'Choose a time.'
    if (f.kind !== 'deadline' && !(f.minutes >= 5 && f.minutes <= 480)) x.minutes = 'Use 5 to 480 minutes.'
    setErrors(x)
    if (Object.keys(x).length) return
    const input = { ...f, title: f.title.trim(), minutes: f.kind === 'deadline' ? 0 : f.minutes }
    const done = (verb: string) => () => {
      toast.success(`${verb} for ${fmt(input.date, { weekday: 'long', month: 'short', day: 'numeric' })}`)
      onClose()
    }
    if (task) update.mutate({ id: task.id, patch: input }, { onSuccess: done('Saved') })
    else create.mutate([input], { onSuccess: done('Added') })
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={task ? 'Edit task' : 'Add a task'}
      footer={
        <>
          {task && (
            <Button
              variant="ghost"
              icon={Trash2}
              className="mr-auto text-error-ink hover:bg-error-soft hover:text-error-ink"
              onClick={() => {
                const { id: _id, ...copy } = task
                remove.mutate(task.id, { onSuccess: () => toast.success('Task deleted', { label: 'Undo', onClick: () => create.mutate([copy]) }) })
                onClose()
              }}
            >
              Delete
            </Button>
          )}
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" form="task-form" loading={create.isPending || update.isPending}>
            {task ? 'Save changes' : 'Add task'}
          </Button>
        </>
      }
    >
      <form id="task-form" onSubmit={submit} noValidate className="grid gap-4 sm:grid-cols-2">
        <Input className="sm:col-span-2" label="What will you work on?" value={f.title} maxLength={90} error={errors.title} onChange={(e) => set({ title: e.target.value })} data-autofocus />
        <Select label="Type" value={f.kind} onChange={(e) => set({ kind: e.target.value as TaskKind })} options={Object.entries(KINDS).map(([value, k]) => ({ value, label: k.label }))} />
        <Select label="Subject" value={f.subject} onChange={(e) => set({ subject: e.target.value })} options={[...new Set([...SUBJECTS, f.subject])].map((s) => ({ value: s, label: s }))} />
        <Input label="Date" type="date" value={f.date} error={errors.date} onChange={(e) => set({ date: e.target.value })} />
        <Input label="Time" type="time" value={f.time} error={errors.time} onChange={(e) => set({ time: e.target.value })} />
        {f.kind !== 'deadline' && <Input label="Duration in minutes" type="number" min={5} max={480} step={5} value={f.minutes || ''} error={errors.minutes} onChange={(e) => set({ minutes: Number(e.target.value) })} />}
        <div className="sm:col-span-2">
          <Switch label="Remind me" description="Shows in your notifications on the day." checked={f.remind} onChange={(remind) => set({ remind })} />
        </div>
      </form>
    </Modal>
  )
}
