import { useQueryClient } from '@tanstack/react-query'
import { Bell, Database, Download, Globe2, LogOut, type LucideIcon, Palette, RefreshCw, ShieldCheck, Trash2, UserRound, WandSparkles } from 'lucide-react'
import { type ReactNode, useState } from 'react'
import { NavLink, Navigate, useNavigate, useParams } from 'react-router'
import { Avatar } from '@/components/ui/Avatar'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { Input, Segmented, Select, Switch } from '@/components/ui/Field'
import { ConfirmDialog } from '@/components/ui/Modal'
import { PageSkeleton } from '@/components/ui/States'
import { useAuth } from '@/context/AuthContext'
import { useToast } from '@/context/ToastContext'
import { useSettings, useUpdateSettings } from '@/hooks/queries'
import { cn } from '@/lib/cn'
import { today } from '@/lib/date'
import { downloadFile } from '@/lib/format'
import { authService } from '@/services/authService'
import { config } from '@/services/config'
import { settingsService } from '@/services/settingsService'
import type { AppSettings } from '@/types'

const SECTIONS: { id: string; label: string; icon: LucideIcon }[] = [
  { id: 'profile', label: 'Profile', icon: UserRound },
  { id: 'security', label: 'Account security', icon: ShieldCheck },
  { id: 'ai', label: 'AI preferences', icon: WandSparkles },
  { id: 'notifications', label: 'Notifications', icon: Bell },
  { id: 'appearance', label: 'Appearance', icon: Palette },
  { id: 'language', label: 'Language', icon: Globe2 },
  { id: 'data', label: 'Data management', icon: Database },
]
const Panel = ({ title, intro, children }: { title: string; intro: string; children: ReactNode }) => (
  <Card aria-label={title} className="sm:!p-8">
    <h1 className="text-xl font-semibold tracking-[-0.015em]">{title}</h1>
    <p className="mt-1 text-slate-ink">{intro}</p>
    <div className="mt-6">{children}</div>
  </Card>
)
const Row = ({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) => (
  <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 py-4">
    <div className="min-w-0 flex-1 basis-56">
      <p className="text-sm font-semibold">{label}</p>
      {hint && <p className="mt-0.5 text-[0.8125rem] text-slate-ink">{hint}</p>}
    </div>
    {children}
  </div>
)

function Profile() {
  const { user, updateProfile } = useAuth()
  const toast = useToast()
  const [f, setF] = useState({ name: user!.name, email: user!.email, institution: user!.institution, level: user!.level, goal: user!.goal })
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [busy, setBusy] = useState(false)
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF((x) => ({ ...x, [k]: e.target.value }))
  const dirty = (Object.keys(f) as (keyof typeof f)[]).some((k) => f[k] !== user![k])
  return (
    <Panel title="Profile" intro="How you appear in StudyPilot, and what you are working toward.">
      <div className="mb-6 flex items-center gap-4">
        <Avatar name={f.name || 'Student'} className="size-16 text-xl" />
        <p className="text-sm text-slate-ink">Your picture is made from your initials.</p>
      </div>
      <form
        noValidate
        className="grid gap-4 sm:grid-cols-2"
        onSubmit={async (e) => {
          e.preventDefault()
          const x: Record<string, string> = {}
          if (f.name.trim().length < 2) x.name = 'Enter your name.'
          if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email)) x.email = 'Enter an email address, such as you@example.com.'
          setErrors(x)
          if (Object.keys(x).length) return
          setBusy(true)
          await updateProfile({ ...f, name: f.name.trim() }).then(() => toast.success('Profile saved'), (err: Error) => toast.error(err.message))
          setBusy(false)
        }}
      >
        <Input label="Name" autoComplete="name" value={f.name} onChange={set('name')} error={errors.name} />
        <Input label="Email" type="email" autoComplete="email" value={f.email} onChange={set('email')} error={errors.email} />
        <Input label="School or university" autoComplete="organization" value={f.institution} onChange={set('institution')} />
        <Select label="Level" value={f.level} onChange={set('level')} options={[...new Set([f.level, 'Secondary school', 'Undergraduate', 'Postgraduate', 'Competitive exams', 'Self-taught'])].filter(Boolean).map((v) => ({ value: v, label: v }))} />
        <Input className="sm:col-span-2" label="Current goal" value={f.goal} maxLength={120} onChange={set('goal')} />
        <Button type="submit" className="justify-self-start" loading={busy} disabled={!dirty}>
          Save profile
        </Button>
      </form>
    </Panel>
  )
}

function Security() {
  const { signOut } = useAuth()
  const toast = useToast()
  const navigate = useNavigate()
  const [f, setF] = useState({ current: '', next: '', again: '' })
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [busy, setBusy] = useState(false)
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF((x) => ({ ...x, [k]: e.target.value }))
  return (
    <Panel title="Account security" intro="Change your password or sign out.">
      <form
        noValidate
        className="grid max-w-md gap-4"
        onSubmit={async (e) => {
          e.preventDefault()
          const x: Record<string, string> = {}
          if (!f.current) x.current = 'Enter your current password.'
          if (f.next.length < 8) x.next = 'Use at least 8 characters.'
          else if (f.next === f.current) x.next = 'Choose one you are not already using.'
          if (f.again !== f.next) x.again = 'The two passwords do not match.'
          setErrors(x)
          if (Object.keys(x).length) return
          setBusy(true)
          try {
            await authService.changePassword(f.current, f.next)
            if (config.useMocks) toast.info('That works, but demo mode keeps no passwords, so nothing changed.')
            else toast.success('Password changed')
            setF({ current: '', next: '', again: '' })
          } catch (err) {
            setErrors({ current: err instanceof Error ? err.message : 'The password was not changed.' })
          }
          setBusy(false)
        }}
      >
        <Input label="Current password" type="password" autoComplete="current-password" value={f.current} onChange={set('current')} error={errors.current} />
        <Input label="New password" type="password" autoComplete="new-password" value={f.next} onChange={set('next')} error={errors.next} hint="At least 8 characters" />
        <Input label="Repeat new password" type="password" autoComplete="new-password" value={f.again} onChange={set('again')} error={errors.again} />
        <Button type="submit" className="justify-self-start" loading={busy}>
          Change password
        </Button>
      </form>
      <div className="mt-7 border-t">
        <Row label="Sign out" hint="You can come back any time.">
          <Button
            variant="secondary"
            icon={LogOut}
            onClick={async () => {
              await signOut()
              navigate('/')
            }}
          >
            Sign out
          </Button>
        </Row>
      </div>
    </Panel>
  )
}

function Data() {
  const qc = useQueryClient()
  const toast = useToast()
  const navigate = useNavigate()
  const { deleteAccount } = useAuth()
  const [ask, setAsk] = useState<'reset' | 'clear' | 'delete' | null>(null)
  const [busy, setBusy] = useState(false)
  const act = {
    reset: { title: 'Restore the sample data?', body: 'Your uploads, conversations, notes and results will be replaced by the original sample content.', confirm: 'Restore sample data', run: async () => { await settingsService.resetSample(); toast.success('Sample data restored') } },
    clear: { title: 'Clear all study data?', body: 'Every document, conversation, note, quiz result and task will be removed. Your account and settings stay. This can’t be undone.', confirm: 'Clear study data', run: async () => { await settingsService.clearData(); toast.success('Study data cleared') } },
    delete: { title: 'Delete your account?', body: 'Your profile and all study data will be removed for good. Export a copy first if you may want it.', confirm: 'Delete account', run: async () => { await deleteAccount(); await settingsService.wipe(); toast.success('Account deleted'); navigate('/') } },
  }
  const a = ask && act[ask]
  return (
    <Panel title="Data management" intro={config.useMocks ? 'In demo mode everything is stored in this browser and nothing is sent to a server.' : 'Export or remove what is stored on your account.'}>
      <div className="divide-y border-y">
        <Row label="Export your data" hint="One JSON file with documents, notes, results and tasks.">
          <Button
            variant="secondary"
            icon={Download}
            onClick={async () => {
              try {
                downloadFile(`studypilot-export-${today()}.json`, JSON.stringify(await settingsService.exportData(), null, 2), 'application/json')
                toast.success('Export downloaded')
              } catch (e) {
                toast.error(e instanceof Error ? e.message : 'The export failed. Try again.')
              }
            }}
          >
            Export data
          </Button>
        </Row>
        {config.useMocks && (
          <Row label="Restore sample data" hint="Start again with the original demo content.">
            <Button variant="secondary" icon={RefreshCw} onClick={() => setAsk('reset')}>
              Restore
            </Button>
          </Row>
        )}
        <Row label="Clear study data" hint="Empties the workspace but keeps your account.">
          <Button variant="secondary" icon={Trash2} onClick={() => setAsk('clear')}>
            Clear data
          </Button>
        </Row>
        <Row label="Delete account" hint="Removes your profile and everything in it.">
          <Button variant="danger" icon={Trash2} onClick={() => setAsk('delete')}>
            Delete account
          </Button>
        </Row>
      </div>
      <ConfirmDialog
        open={!!a}
        onClose={() => setAsk(null)}
        title={a?.title ?? ''}
        body={a?.body}
        confirmLabel={a?.confirm ?? 'Confirm'}
        danger={ask !== 'reset'}
        loading={busy}
        onConfirm={async () => {
          if (!a) return
          setBusy(true)
          try {
            await a.run()
            await qc.invalidateQueries()
          } catch (e) {
            toast.error(e instanceof Error ? e.message : 'That did not work. Try again.')
          }
          setBusy(false)
          setAsk(null)
        }}
      />
    </Panel>
  )
}

function Preferences({ section, s }: { section: string; s: AppSettings }) {
  const save = useUpdateSettings()
  const toast = useToast()
  const set = <K extends keyof AppSettings>(k: K, p: Partial<AppSettings[K]>) => save.mutate({ ...s, [k]: { ...s[k], ...p } })
  if (section === 'ai')
    return (
      <Panel title="AI preferences" intro="These shape every answer the tutor gives from now on.">
        <div className="divide-y border-y">
          <Row label="Answer length" hint="Concise gives the core idea. Thorough adds more background.">
            <Segmented label="Answer length" value={s.ai.depth} onChange={(depth) => set('ai', { depth })} options={[{ value: 'concise', label: 'Concise' }, { value: 'balanced', label: 'Balanced' }, { value: 'thorough', label: 'Thorough' }]} />
          </Row>
          <Switch label="Include examples" description="Adds a worked or real-world example." checked={s.ai.examples} onChange={(examples) => set('ai', { examples })} />
          <Switch label="Include definitions" description="Lists important terms at the end." checked={s.ai.definitions} onChange={(definitions) => set('ai', { definitions })} />
          <Switch label="Show source citations" description="Links each answer to the page it came from." checked={s.ai.citations} onChange={(citations) => set('ai', { citations })} />
        </div>
      </Panel>
    )
  if (section === 'notifications')
    return (
      <Panel title="Notifications" intro="Choose what shows up under the bell.">
        <div className="divide-y border-y">
          <Switch label="Study reminders" description="Tasks you asked to be reminded about." checked={s.notifications.studyReminders} onChange={(studyReminders) => set('notifications', { studyReminders })} />
          <Row label="Remind me at" hint="Tasks for the day appear from this time.">
            <Input hideLabel label="Reminder time" type="time" className="w-32" disabled={!s.notifications.studyReminders} value={s.notifications.reminderTime} onChange={(e) => e.target.value && set('notifications', { reminderTime: e.target.value })} />
          </Row>
          <Switch label="Revision due" description="When flashcards are ready to review." checked={s.notifications.revisionDue} onChange={(revisionDue) => set('notifications', { revisionDue })} />
          <Switch label="Weekly insights" description="A short summary of what changed." checked={s.notifications.weeklyReport} onChange={(weeklyReport) => set('notifications', { weeklyReport })} />
          <Switch label="Product news" description={config.useMocks ? 'Saved with your settings. Demo mode never sends any.' : 'Occasional updates about new features.'} checked={s.notifications.productNews} onChange={(productNews) => set('notifications', { productNews })} />
        </div>
      </Panel>
    )
  if (section === 'appearance')
    return (
      <Panel title="Appearance" intro="StudyPilot is designed light, for long reading sessions.">
        <div className="divide-y border-y">
          <Row label="Text size">
            <Segmented label="Text size" value={s.appearance.textSize} onChange={(textSize) => set('appearance', { textSize })} options={[{ value: 'small', label: 'Small' }, { value: 'default', label: 'Default' }, { value: 'large', label: 'Large' }]} />
          </Row>
          <Row label="3D scenes" hint="Still scenes use less battery.">
            <Segmented label="3D scenes" value={s.appearance.scenes} onChange={(scenes) => set('appearance', { scenes })} options={[{ value: 'live', label: 'Live' }, { value: 'still', label: 'Still' }]} />
          </Row>
          <Row label="Week starts on">
            <Segmented label="Week starts on" value={String(s.appearance.weekStart) as '0' | '1'} onChange={(v) => set('appearance', { weekStart: Number(v) as 0 | 1 })} options={[{ value: '1', label: 'Monday' }, { value: '0', label: 'Sunday' }]} />
          </Row>
          <Switch label="Reduce motion" description="Turns off page transitions and moving scenes. Your device setting is always respected." checked={s.appearance.reduceMotion} onChange={(reduceMotion) => set('appearance', { reduceMotion })} />
        </div>
      </Panel>
    )
  return (
    <Panel title="Language" intro="The interface is in English for now. Dates and times follow your device.">
      <div className="grid max-w-md gap-4">
        <Select
          label="Preferred answer language"
          hint={config.useMocks ? 'The demo engine only writes English. This choice is sent to the tutor once a backend is connected.' : undefined}
          value={s.language.answers}
          onChange={(e) => {
            set('language', { answers: e.target.value })
            toast.success('Language preference saved')
          }}
          options={['English', 'Hindi', 'Spanish', 'French', 'German', 'Portuguese', 'Arabic', 'Mandarin Chinese'].map((l) => ({ value: l, label: l }))}
        />
      </div>
    </Panel>
  )
}

export default function Settings() {
  const { section = 'profile' } = useParams()
  const { data } = useSettings()
  if (!SECTIONS.some((s) => s.id === section)) return <Navigate to="/app/settings" replace />
  if (!data) return <PageSkeleton />
  return (
    <div className="mx-auto grid max-w-5xl items-start gap-5 lg:grid-cols-[14.5rem_1fr]">
      <nav aria-label="Settings" className="no-scrollbar -mx-3.5 overflow-x-auto px-3.5 lg:mx-0 lg:px-0">
        <ul className="flex gap-1 lg:grid">
          {SECTIONS.map(({ id, label, icon: Icon }) => (
            <li key={id}>
              <NavLink to={id === 'profile' ? '/app/settings' : `/app/settings/${id}`} end className={({ isActive }) => cn('flex items-center gap-2.5 rounded-md px-3 py-2.5 text-sm font-semibold whitespace-nowrap', isActive ? 'bg-mint text-teal-ink' : 'text-slate-ink hover:bg-mint-soft hover:text-ink')}>
                <Icon className="size-4.5" aria-hidden />
                {label}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>
      <div className="min-w-0">{section === 'profile' ? <Profile /> : section === 'security' ? <Security /> : section === 'data' ? <Data /> : <Preferences section={section} s={data} />}</div>
    </div>
  )
}
