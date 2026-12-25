import { useEffect, useState } from 'react'
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router'
import { DemoButton } from '@/components/landing/DemoButton'
import { StudyBook } from '@/components/three/scenes'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Field'
import { Logo } from '@/components/ui/Logo'
import { useAuth } from '@/context/AuthContext'
import { ApiError } from '@/services/apiClient'
import { config } from '@/services/config'

/** Only same-app paths are followed, so `next` cannot send people elsewhere. */
export const safeNext = (next: string | null) => (next && /^\/app(\/|\?|$)/.test(next) ? next : '/app')

export default function AuthPage({ mode }: { mode: 'signin' | 'signup' }) {
  const up = mode === 'signup'
  const { signIn, signUp, status } = useAuth()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const next = safeNext(params.get('next'))
  const plan = params.get('plan')
  const [form, setForm] = useState({ name: '', email: '', password: '' })
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    document.title = `${up ? 'Create an account' : 'Sign in'} | StudyPilot AI`
    setErrors({})
  }, [up])
  if (status === 'signed-in' && !busy) return <Navigate to={next} replace />

  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) => {
    setForm((f) => ({ ...f, [k]: e.target.value }))
    setErrors((x) => ({ ...x, [k]: '', form: '' }))
  }
  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    const found: Record<string, string> = {}
    if (up && form.name.trim().length < 2) found.name = 'Enter your name.'
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) found.email = 'Enter an email address, such as you@example.com.'
    if (form.password.length < 8) found.password = 'Use at least 8 characters.'
    setErrors(found)
    if (Object.keys(found).length) return
    setBusy(true)
    try {
      const email = form.email.trim().toLowerCase()
      await (up ? signUp({ name: form.name.trim(), email, password: form.password }) : signIn({ email, password: form.password }))
      navigate(next, { replace: true })
    } catch (err) {
      setErrors(err instanceof ApiError ? { form: err.message, ...err.fields } : { form: 'Something went wrong. Try again.' })
      setBusy(false)
    }
  }

  return (
    <div className="grid min-h-dvh lg:grid-cols-[1fr_1.1fr]">
      <main className="flex flex-col px-5 py-7 sm:px-12">
        <Link to="/" aria-label="StudyPilot AI home" className="self-start rounded-md">
          <Logo />
        </Link>
        <div className="m-auto w-full max-w-sm py-10">
          <h1 className="text-3xl font-bold tracking-[-0.03em]">{up ? 'Create your account' : 'Welcome back'}</h1>
          <p className="mt-2 text-slate-ink">{plan ? `You chose the ${plan} plan. No payment is needed in this demo.` : up ? 'Start with one chapter. It takes a minute.' : 'Pick up where you left off.'}</p>
          <form onSubmit={submit} noValidate className="mt-7 grid gap-4">
            {up && <Input label="Name" autoComplete="name" value={form.name} onChange={set('name')} error={errors.name} />}
            <Input label="Email" type="email" autoComplete="email" value={form.email} onChange={set('email')} error={errors.email} />
            <Input label="Password" type="password" autoComplete={up ? 'new-password' : 'current-password'} value={form.password} onChange={set('password')} error={errors.password} hint={config.useMocks ? 'Demo mode accepts any 8 characters and never stores them.' : undefined} />
            {errors.form && (
              <p role="alert" className="rounded-md bg-error-soft px-3 py-2.5 text-sm font-medium text-error-ink">
                {errors.form}
              </p>
            )}
            <Button type="submit" size="lg" loading={busy}>
              {up ? 'Create account' : 'Sign in'}
            </Button>
          </form>
          <div className="my-5 flex items-center gap-3 text-xs text-slate-ink before:h-px before:flex-1 before:bg-line-strong after:h-px after:flex-1 after:bg-line-strong">or</div>
          <DemoButton variant="secondary" size="lg" className="w-full" to={next}>
            Use the sample account
          </DemoButton>
          <p className="mt-6 text-center text-sm text-slate-ink">
            {up ? 'Already have an account? ' : 'New here? '}
            <Link to={`${up ? '/signin' : '/signup'}${params.get('next') ? `?next=${encodeURIComponent(next)}` : ''}`} className="font-semibold text-teal-deep hover:underline">
              {up ? 'Sign in' : 'Create an account'}
            </Link>
          </p>
        </div>
      </main>
      <aside className="relative hidden flex-col justify-center overflow-hidden border-l bg-[radial-gradient(80%_60%_at_20%_80%,#ddf5ee,transparent),radial-gradient(70%_60%_at_90%_15%,#fbeedd,transparent)] lg:flex">
        <StudyBook spread={up ? 0 : 2} className="h-[58vh]" />
        <p className="mx-auto max-w-md px-8 text-center font-read text-xl leading-relaxed">Learn smarter. Understand deeper. Perform better.</p>
      </aside>
    </div>
  )
}
