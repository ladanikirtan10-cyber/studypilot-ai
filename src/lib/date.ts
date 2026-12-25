/** Local-time calendar helpers. Dates travel through the app as `YYYY-MM-DD`. */
export type ISODate = string

export function toISO(d: Date): ISODate {
  const p = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`
}

export function fromISO(s: ISODate): Date {
  const [y, m, d] = s.split('-').map(Number)
  return new Date(y, m - 1, d)
}

export const today = (): ISODate => toISO(new Date())

export function addDays(s: ISODate, n: number): ISODate {
  const d = fromISO(s)
  d.setDate(d.getDate() + n)
  return toISO(d)
}

export function addMonths(s: ISODate, n: number): ISODate {
  const d = fromISO(s)
  return toISO(new Date(d.getFullYear(), d.getMonth() + n, 1))
}

export const daysBetween = (a: ISODate, b: ISODate) =>
  Math.round((fromISO(b).getTime() - fromISO(a).getTime()) / 86_400_000)

/** weekStart: 0 = Sunday, 1 = Monday */
export function startOfWeek(s: ISODate, weekStart: 0 | 1 = 1): ISODate {
  const day = fromISO(s).getDay()
  return addDays(s, -((day - weekStart + 7) % 7))
}

export const weekDays = (start: ISODate) => Array.from({ length: 7 }, (_, i) => addDays(start, i))

/** Six-week grid that contains the whole month. */
export function monthGrid(s: ISODate, weekStart: 0 | 1 = 1): ISODate[] {
  const d = fromISO(s)
  const first = toISO(new Date(d.getFullYear(), d.getMonth(), 1))
  const start = startOfWeek(first, weekStart)
  return Array.from({ length: 42 }, (_, i) => addDays(start, i))
}

export const fmt = (s: ISODate, o: Intl.DateTimeFormatOptions) =>
  fromISO(s).toLocaleDateString(undefined, o)

export const fmtShort = (s: ISODate) => fmt(s, { month: 'short', day: 'numeric' })

export function relativeDay(s: ISODate): string {
  const n = daysBetween(today(), s)
  if (n === 0) return 'Today'
  if (n === 1) return 'Tomorrow'
  if (n === -1) return 'Yesterday'
  if (n > 1 && n < 7) return `In ${n} days`
  if (n < -1 && n > -7) return `${-n} days ago`
  return fmtShort(s)
}

export function timeAgo(iso: string): string {
  const m = Math.round((Date.now() - new Date(iso).getTime()) / 60_000)
  if (m < 1) return 'Just now'
  if (m < 60) return `${m} min ago`
  const h = Math.round(m / 60)
  if (h < 24) return `${h} hr ago`
  const d = Math.round(h / 24)
  return d < 7 ? `${d} ${d === 1 ? 'day' : 'days'} ago` : fmtShort(toISO(new Date(iso)))
}
