import { Area, Bar, type BaseTickContentProps, BarChart, CartesianGrid, ComposedChart, Line, PolarAngleAxis, PolarGrid, PolarRadiusAxis, Radar, RadarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { useMediaQuery, useReducedMotionPref } from '@/hooks/useMedia'

export const S1 = 'var(--color-series-1)'
export const S2 = 'var(--color-series-2)'
const axis = { tick: { fill: 'var(--color-slate-ink)', fontSize: 12 }, tickLine: false, axisLine: false } as const
const grid = <CartesianGrid vertical={false} stroke="var(--color-line)" />

export interface Series {
  key: string
  label: string
  color: string
  dashed?: boolean
  area?: boolean
}

interface TipProps {
  active?: boolean
  label?: string | number
  payload?: { dataKey?: unknown; value?: unknown; color?: string; payload?: Record<string, unknown> }[]
  series: Series[]
  format: (v: number) => string
  titleKey?: string
}

function Tip({ active, payload, label, series, format, titleKey }: TipProps) {
  if (!active || !payload?.length) return null
  const seen = new Set<unknown>()
  const rows = payload.filter((p) => p.value !== null && p.value !== undefined && !seen.has(p.dataKey) && seen.add(p.dataKey))
  return (
    <div className="rounded-md border bg-white px-3 py-2 text-[0.8125rem] shadow-float">
      <p className="mb-1 font-semibold">{titleKey ? String(payload[0].payload?.[titleKey] ?? label) : label}</p>
      {rows.map((p) => {
        const s = series.find((x) => x.key === p.dataKey)
        return s ? (
          <p key={s.key} className="flex items-center gap-2 text-slate-ink">
            <span className="size-2 rounded-full" style={{ background: s.color }} />
            {s.label}
            <span className="ml-auto pl-4 font-semibold text-ink tabular-nums">{format(Number(p.value))}</span>
          </p>
        ) : null
      })}
    </div>
  )
}

interface CartesianProps {
  data: object[]
  x: string
  series: Series[]
  format?: (v: number) => string
  domain?: [number, number]
  titleKey?: string
  label: string
  unit?: string
}

export function LineAreaChart({ data, x, series, format = String, domain, titleKey, label, unit }: CartesianProps) {
  const still = useReducedMotionPref()
  return (
    <ResponsiveContainer width="100%" height="100%">
      <ComposedChart data={data} margin={{ top: 8, right: 12, bottom: 0, left: 0 }} aria-label={label}>
        {grid}
        <XAxis dataKey={x} {...axis} minTickGap={24} dy={6} />
        <YAxis {...axis} domain={domain} width={44} unit={unit} />
        <Tooltip cursor={{ stroke: 'var(--color-slate)', strokeWidth: 1 }} content={<Tip series={series} format={format} titleKey={titleKey} />} />
        {series.filter((s) => s.area).map((s) => (
          <Area key={`${s.key}-area`} type="monotone" dataKey={s.key} stroke="none" fill={s.color} fillOpacity={0.1} isAnimationActive={!still} tooltipType="none" activeDot={false} />
        ))}
        {series.map((s) => (
          <Line key={s.key} type="monotone" dataKey={s.key} stroke={s.color} strokeWidth={2} strokeLinecap="round" strokeDasharray={s.dashed ? '5 5' : undefined} dot={data.length <= 12 ? { r: 4, fill: s.color, stroke: '#fff', strokeWidth: 2, strokeDasharray: '0' } : false} activeDot={{ r: 5.5, stroke: '#fff', strokeWidth: 2 }} isAnimationActive={!still} />
        ))}
      </ComposedChart>
    </ResponsiveContainer>
  )
}

export function ColumnChart({ data, x, series, format = String, titleKey, label, unit }: CartesianProps) {
  const still = useReducedMotionPref()
  return (
    <ResponsiveContainer width="100%" height="100%">
      <BarChart data={data} margin={{ top: 8, right: 4, bottom: 0, left: 0 }} barGap={2} barCategoryGap="24%" aria-label={label}>
        {grid}
        <XAxis dataKey={x} {...axis} dy={6} />
        <YAxis {...axis} width={44} unit={unit} allowDecimals={false} />
        <Tooltip cursor={{ fill: 'var(--color-mint-soft)' }} content={<Tip series={series} format={format} titleKey={titleKey} />} />
        {series.map((s) => (
          <Bar key={s.key} dataKey={s.key} fill={s.color} radius={[4, 4, 0, 0]} maxBarSize={24} isAnimationActive={!still} />
        ))}
      </BarChart>
    </ResponsiveContainer>
  )
}

/** Subject names wrap onto two lines, so the radar keeps its size in narrow cards. */
function SubjectTick({ x, y, cy, textAnchor, payload }: BaseTickContentProps & { cy?: number | string }) {
  const words = String(payload.value).replace('Artificial Intelligence', 'AI').split(' ')
  const up = Number(y) < Number(cy) && textAnchor === 'middle'
  return (
    <text x={x} y={Number(y) - (up ? (words.length - 1) * 14 : 0)} textAnchor={textAnchor} fill="var(--color-ink)" fontSize={12}>
      {words.map((w, i) => (
        <tspan key={w} x={x} dy={i ? 14 : 0}>
          {w}
        </tspan>
      ))}
    </text>
  )
}

export function MasteryChart({ data, series, label }: { data: { subject: string; mastery: number; previous: number }[]; series: Series[]; label: string }) {
  const still = useReducedMotionPref()
  const narrow = useMediaQuery('(max-width: 479px)')
  return (
    <ResponsiveContainer width="100%" height="100%">
      <RadarChart data={data} outerRadius={narrow ? '64%' : '72%'} aria-label={label}>
        <PolarGrid stroke="var(--color-line-strong)" />
        <PolarAngleAxis dataKey="subject" tick={SubjectTick} />
        <PolarRadiusAxis domain={[0, 100]} tick={{ fill: 'var(--color-slate-ink)', fontSize: 11 }} tickCount={3} axisLine={false} angle={54} />
        <Tooltip content={<Tip series={series} format={(v) => `${v}%`} titleKey="subject" />} />
        {[...series].reverse().map((s) => (
          <Radar key={s.key} dataKey={s.key} stroke={s.color} strokeWidth={2} strokeDasharray={s.dashed ? '5 5' : undefined} fill={s.color} fillOpacity={s.dashed ? 0 : 0.14} isAnimationActive={!still} dot={{ r: 3.5, fill: s.color, fillOpacity: 1 }} />
        ))}
      </RadarChart>
    </ResponsiveContainer>
  )
}
