import { ButtonLink } from '@/components/ui/Button'
import { StudyBook } from '@/components/three/scenes'

export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-xl flex-col items-center justify-center px-5 text-center">
      <StudyBook spread={1} className="h-72 w-full" />
      <h1 className="mt-4 text-3xl font-bold tracking-[-0.03em]">This page isn’t in the book</h1>
      <p className="mt-2 text-slate-ink">The link may be old, or the address may have a typo.</p>
      <div className="mt-6 flex gap-3">
        <ButtonLink to="/app">Go to your dashboard</ButtonLink>
        <ButtonLink to="/" variant="secondary">
          Home page
        </ButtonLink>
      </div>
    </main>
  )
}
