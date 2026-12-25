import { BookOpen, Flag, Layers, ListChecks, type LucideIcon } from 'lucide-react'
import type { TaskKind } from '@/types'

export const KINDS: Record<TaskKind, { label: string; icon: LucideIcon; chip: string; bar: string }> = {
  study: { label: 'Study session', icon: BookOpen, chip: 'bg-mint text-teal-ink', bar: 'bg-teal' },
  revision: { label: 'Revision', icon: Layers, chip: 'bg-gold-soft text-gold-ink', bar: 'bg-[#c98a2b]' },
  quiz: { label: 'Quiz', icon: ListChecks, chip: 'bg-sky text-[#2a5568]', bar: 'bg-[#5d95a8]' },
  deadline: { label: 'Exam or deadline', icon: Flag, chip: 'bg-error-soft text-error-ink', bar: 'bg-error-ink' },
}
