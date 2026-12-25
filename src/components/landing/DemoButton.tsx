import type { ComponentProps } from 'react'
import { useState } from 'react'
import { useNavigate } from 'react-router'
import { Button } from '@/components/ui/Button'
import { useAuth } from '@/context/AuthContext'
import { useToast } from '@/context/ToastContext'

/** Opens the workspace with the built-in sample account. */
export function DemoButton({ children, to = '/app', ...rest }: ComponentProps<typeof Button> & { to?: string }) {
  const { signInDemo } = useAuth()
  const navigate = useNavigate()
  const toast = useToast()
  const [busy, setBusy] = useState(false)
  return (
    <Button
      {...rest}
      loading={busy}
      onClick={async () => {
        setBusy(true)
        try {
          await signInDemo()
          navigate(to)
        } catch (e) {
          toast.error(e instanceof Error ? e.message : 'The demo could not start.')
          setBusy(false)
        }
      }}
    >
      {children}
    </Button>
  )
}
