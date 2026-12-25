import { BarChart3, Table2 } from 'lucide-react'
import { type ReactNode, useState } from 'react'
import { IconButton } from '@/components/ui/Button'
import { DashboardCard } from '@/components/ui/Card'

export interface TableView {
  columns: string[]
  rows: (string | number)[][]
}

/** Chart panel with a legend and a built-in table view of the same numbers. */
export function ChartCard({ title, description, legend, table, children, className, height = 260 }: { title: string; description?: ReactNode; legend?: { label: string; color: string; dashed?: boolean }[]; table: TableView; children: ReactNode; className?: string; height?: number }) {
  const [asTable, setAsTable] = useState(false)
  return (
    <DashboardCard
      title={title}
      description={description}
      className={className}
      action={<IconButton size="sm" icon={asTable ? BarChart3 : Table2} label={asTable ? 'Show as chart' : 'Show as table'} onClick={() => setAsTable((v) => !v)} />}
    >
      {asTable ? (
        <div className="overflow-auto" style={{ maxHeight: height + 28 }} tabIndex={0} role="region" aria-label={`${title}, table`}>
          <table className="w-full text-left text-sm">
            <thead>
              <tr>
                {table.columns.map((c) => (
                  <th key={c} scope="col" className="border-b py-2 pr-4 font-semibold">
                    {c}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {table.rows.map((r, i) => (
                <tr key={i}>
                  {r.map((v, j) => (
                    <td key={j} className="border-b py-2 pr-4 tabular-nums">
                      {v}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <>
          {legend && (
            <ul className="mb-3 flex flex-wrap gap-x-5 gap-y-1 text-[0.8125rem] text-slate-ink">
              {legend.map((l) => (
                <li key={l.label} className="flex items-center gap-2">
                  <span aria-hidden className="w-4 border-t-[3px]" style={{ borderColor: l.color, borderStyle: l.dashed ? 'dashed' : 'solid' }} />
                  {l.label}
                </li>
              ))}
            </ul>
          )}
          <div style={{ height }} className="min-w-0">
            {children}
          </div>
        </>
      )}
    </DashboardCard>
  )
}
