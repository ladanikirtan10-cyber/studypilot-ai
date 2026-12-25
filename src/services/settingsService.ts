import { today } from '@/lib/date'
import { formatTime } from '@/lib/format'
import type { AppNotification, AppSettings } from '@/types'
import { request } from './apiClient'
import { pick } from './config'
import { clearDemo, db, resetDemo, save, wipeDemo } from './mock/db'
import { wait } from './mock/latency'

export interface SettingsService {
  get(): Promise<AppSettings>
  update(settings: AppSettings): Promise<AppSettings>
  notifications(): Promise<AppNotification[]>
  markRead(id: string | 'all'): Promise<void>
  exportData(): Promise<unknown>
  /** Demo only: puts the sample content back. */
  resetSample(): Promise<void>
  clearData(): Promise<void>
  /** Removes everything, used when an account is deleted. */
  wipe(): Promise<void>
}

const live: SettingsService = {
  get: () => request('/settings'),
  update: (body) => request('/settings', { method: 'PUT', body }),
  notifications: () => request('/notifications'),
  markRead: (id) => request(`/notifications/${id}/read`, { method: 'POST' }),
  exportData: () => request('/account/export'),
  resetSample: () => request('/account/reset-sample', { method: 'POST' }),
  clearData: () => request('/account/data', { method: 'DELETE' }),
  wipe: async () => undefined,
}

/** Adds one reminder per flagged task, on its day, once the chosen time has passed. */
function remindToday(at: string) {
  const now = new Date().toTimeString().slice(0, 5)
  if (now < at) return
  const d = db()
  const fresh = d.tasks.filter((t) => t.remind && !t.done && t.date === today() && !d.notifications.some((x) => x.id === `rem_${t.id}_${t.date}`))
  if (!fresh.length) return
  for (const t of fresh)
    d.notifications.unshift({ id: `rem_${t.id}_${t.date}`, kind: 'plan', title: t.title, body: `${t.kind === 'deadline' ? 'Due' : 'Planned for'} today at ${formatTime(t.time)}.`, to: `/app/planner?date=${t.date}`, createdAt: new Date().toISOString(), read: false })
  save()
}

const mock: SettingsService = {
  get: async () => structuredClone(db().settings),
  async update(settings) {
    db().settings = settings
    save()
    return structuredClone(settings)
  },
  async notifications() {
    const n = db().settings.notifications
    remindToday(n.reminderTime)
    const muted = { revision: !n.revisionDue, insight: !n.weeklyReport, plan: !n.studyReminders, document: false, quiz: false }
    return structuredClone(db().notifications.filter((x) => !muted[x.kind]))
  },
  async markRead(id) {
    for (const n of db().notifications) if (id === 'all' || n.id === id) n.read = true
    save()
  },
  async exportData() {
    await wait(300)
    return { exportedAt: new Date().toISOString(), source: 'StudyPilot AI demo mode', ...structuredClone(db()) }
  },
  async resetSample() {
    await wait(400)
    resetDemo()
  },
  async clearData() {
    await wait(400)
    clearDemo()
  },
  wipe: async () => wipeDemo(),
}
export const settingsService = pick(live, mock)
