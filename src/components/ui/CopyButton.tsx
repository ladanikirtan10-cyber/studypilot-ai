import { Check, Copy } from 'lucide-react'
import { useState } from 'react'
import { useToast } from '@/context/ToastContext'
import { IconButton } from './Button'

export function CopyButton({ text, label, className }: { text: string; label: string; className?: string }) {
  const [done, setDone] = useState(false)
  const toast = useToast()
  return (
    <IconButton
      size="sm"
      icon={done ? Check : Copy}
      label={done ? 'Copied' : label}
      className={className}
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text)
          setDone(true)
          setTimeout(() => setDone(false), 1800)
        } catch {
          toast.error('Your browser blocked copying. Select the text instead.')
        }
      }}
    />
  )
}
