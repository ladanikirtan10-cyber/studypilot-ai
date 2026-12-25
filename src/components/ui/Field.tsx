import { ChevronDown, Search, X } from 'lucide-react'
import { type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes, useId } from 'react'
import { cn } from '@/lib/cn'

const control =
  'w-full rounded-md border border-line-strong bg-white px-3 text-sm transition-colors placeholder:text-slate hover:border-teal/50 focus:border-teal-deep focus:outline-2 focus:outline-offset-0 focus:outline-teal/25 disabled:bg-ivory disabled:text-slate-ink aria-invalid:border-error'

interface FieldProps {
  label: string
  hint?: ReactNode
  error?: string
  hideLabel?: boolean
  className?: string
}

function Wrap({ id, label, hint, error, hideLabel, className, children }: FieldProps & { id: string; children: ReactNode }) {
  return (
    <div className={cn('min-w-0', className)}>
      <label htmlFor={id} className={hideLabel ? 'sr-only' : 'mb-1.5 block text-[0.8125rem] font-semibold'}>
        {label}
      </label>
      {children}
      {error ? (
        <p id={`${id}-note`} className="mt-1.5 text-[0.8125rem] font-medium text-error-ink">
          {error}
        </p>
      ) : (
        hint && (
          <p id={`${id}-note`} className="mt-1.5 text-[0.8125rem] text-slate-ink">
            {hint}
          </p>
        )
      )}
    </div>
  )
}

export function Input({ label, hint, error, hideLabel, className, ...rest }: FieldProps & InputHTMLAttributes<HTMLInputElement>) {
  const id = useId()
  return (
    <Wrap {...{ id, label, hint, error, hideLabel, className }}>
      <input id={id} className={cn(control, 'h-10')} aria-invalid={!!error || undefined} aria-describedby={hint || error ? `${id}-note` : undefined} {...rest} />
    </Wrap>
  )
}

export function Textarea({ label, hint, error, hideLabel, className, ...rest }: FieldProps & TextareaHTMLAttributes<HTMLTextAreaElement>) {
  const id = useId()
  return (
    <Wrap {...{ id, label, hint, error, hideLabel, className }}>
      <textarea id={id} className={cn(control, 'min-h-24 py-2.5')} aria-invalid={!!error || undefined} aria-describedby={hint || error ? `${id}-note` : undefined} {...rest} />
    </Wrap>
  )
}

export function Select({
  label,
  hint,
  error,
  hideLabel,
  className,
  options,
  ...rest
}: FieldProps & { options: { value: string; label: string }[] } & SelectHTMLAttributes<HTMLSelectElement>) {
  const id = useId()
  return (
    <Wrap {...{ id, label, hint, error, hideLabel, className }}>
      <div className="relative">
        <select id={id} className={cn(control, 'h-10 appearance-none truncate pr-9')} aria-describedby={hint || error ? `${id}-note` : undefined} {...rest}>
          {options.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
        <ChevronDown className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-slate-ink" aria-hidden />
      </div>
    </Wrap>
  )
}

export function SearchInput({
  value,
  onChange,
  label,
  placeholder,
  className,
}: {
  value: string
  onChange: (v: string) => void
  label: string
  placeholder?: string
  className?: string
}) {
  return (
    <div className={cn('relative min-w-0', className)}>
      <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-slate-ink" aria-hidden />
      <input type="text" role="searchbox" aria-label={label} placeholder={placeholder ?? label} value={value} onChange={(e) => onChange(e.target.value)} className={cn(control, 'h-10 pr-9 pl-9')} />
      {value && (
        <button type="button" aria-label="Clear search" onClick={() => onChange('')} className="absolute top-1/2 right-1.5 grid size-7 -translate-y-1/2 place-items-center rounded-sm text-slate-ink hover:bg-mint-soft">
          <X className="size-3.5" aria-hidden />
        </button>
      )}
    </div>
  )
}

export function Switch({ checked, onChange, label, description, disabled }: { checked: boolean; onChange: (v: boolean) => void; label: string; description?: string; disabled?: boolean }) {
  const id = useId()
  return (
    <div className="flex items-start justify-between gap-6 py-3.5">
      <div>
        <p id={id} className="text-sm font-semibold">
          {label}
        </p>
        {description && <p className="mt-0.5 text-[0.8125rem] text-slate-ink">{description}</p>}
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-labelledby={id}
        disabled={disabled}
        onClick={() => onChange(!checked)}
        className={cn('relative mt-0.5 h-6 w-11 shrink-0 rounded-full transition-colors duration-200 disabled:opacity-50', checked ? 'bg-teal-deep' : 'bg-[#9aa8a4]')}
      >
        <span className={cn('absolute top-0.5 left-0.5 size-5 rounded-full bg-white shadow-sm transition-transform duration-200', checked && 'translate-x-5')} />
      </button>
    </div>
  )
}

export function Segmented<T extends string>({
  value,
  onChange,
  options,
  label,
  className,
}: {
  value: T
  onChange: (v: T) => void
  options: { value: T; label: ReactNode; title?: string }[]
  label: string
  className?: string
}) {
  return (
    <div role="radiogroup" aria-label={label} className={cn('inline-flex rounded-md border border-line-strong bg-white p-0.75', className)}>
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="radio"
          aria-checked={value === o.value}
          aria-label={o.title}
          title={o.title}
          onClick={() => onChange(o.value)}
          className={cn(
            'inline-flex h-8 flex-1 items-center justify-center gap-1.5 rounded-sm px-3 text-[0.8125rem] font-semibold whitespace-nowrap transition-colors',
            value === o.value ? 'bg-mint text-teal-ink' : 'text-slate-ink hover:text-ink',
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  )
}
