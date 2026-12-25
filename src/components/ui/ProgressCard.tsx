import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { DashboardCard } from './Card'
import { ProgressBar } from './Progress'

export interface ProgressRow {
  label: string
  value: number
  /** Short text before the percentage, such as a change or a count. */
  note?: ReactNode
  to?: string
}

/** Titled list of labelled progress bars. Rows link when they have somewhere to go. */
export function ProgressCard({ title, description, rows, empty, className }: { title: string; description?: string; rows: ProgressRow[]; empty?: ReactNode; className?: string }) {
  return (
    <DashboardCard title={title} description={description} className={className}>
      {rows.length ? (
        <ul className="grid gap-1">
          {rows.map((r) => {
            const body = (
              <>
                <span className="mb-2 flex items-baseline justify-between gap-3">
                  <span className="truncate font-medium">{r.label}</span>
                  <span className="flex shrink-0 items-baseline gap-2 tabular-nums">
                    {r.note && <span className="text-xs font-medium text-slate-ink">{r.note}</span>}
                    <span className="font-semibold">{r.value}%</span>
                  </span>
                </span>
                <ProgressBar value={r.value} label={r.label} tone={r.value < 55 ? 'gold' : 'teal'} />
              </>
            )
            return (
              <li key={r.label}>
                {r.to ? (
                  <Link to={r.to} className="-mx-2 block rounded-lg px-2 py-2.5 hover:bg-mint-soft">
                    {body}
                  </Link>
                ) : (
                  <div className="py-2.5">{body}</div>
                )}
              </li>
            )
          })}
        </ul>
      ) : (
        empty
      )}
    </DashboardCard>
  )
}
