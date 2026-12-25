import { AlertTriangle, CheckCircle2, Clock3, Loader, type LucideIcon } from 'lucide-react'
import type { Tone } from '@/components/ui/Badge'
import type { DocumentStatus } from '@/types'

export const STATUS: Record<DocumentStatus, { label: string; tone: Tone; icon: LucideIcon }> = {
  uploaded: { label: 'Uploaded', tone: 'sky', icon: Clock3 },
  processing: { label: 'Processing', tone: 'gold', icon: Loader },
  indexed: { label: 'Indexed', tone: 'success', icon: CheckCircle2 },
  failed: { label: 'Failed', tone: 'error', icon: AlertTriangle },
}
