import { Loader2, type LucideIcon } from 'lucide-react'
import type { ButtonHTMLAttributes, ReactNode } from 'react'
import { Link, type LinkProps } from 'react-router'
import { cn } from '@/lib/cn'

type Variant = 'primary' | 'secondary' | 'soft' | 'ghost' | 'danger'
type Size = 'sm' | 'md' | 'lg'

const base =
  'relative inline-flex shrink-0 items-center justify-center gap-2 rounded-md font-semibold whitespace-nowrap select-none transition-[background-color,border-color,box-shadow,transform,color] duration-200 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-50 disabled:active:translate-y-0'

const variants: Record<Variant, string> = {
  primary: 'bg-teal-deep text-white shadow-key hover:bg-teal-ink',
  secondary: 'border border-line-strong bg-white text-ink shadow-rest hover:border-teal/60 hover:bg-mint-soft',
  soft: 'bg-mint text-teal-ink hover:bg-[#cbeee4]',
  ghost: 'text-slate-ink hover:bg-mint-soft hover:text-teal-ink',
  danger: 'bg-error-ink text-white shadow-rest hover:bg-[#8f3434]',
}
const sizes: Record<Size, string> = {
  sm: 'h-9 px-3 text-[0.8125rem]',
  md: 'h-10 px-4 text-sm',
  lg: 'h-12 px-5.5 text-[0.9375rem]',
}

interface Common {
  variant?: Variant
  size?: Size
  icon?: LucideIcon
  iconRight?: LucideIcon
  children?: ReactNode
}

function Inner({ icon: Icon, iconRight: Right, loading, children }: Common & { loading?: boolean }) {
  return (
    <>
      {loading ? <Loader2 className="size-4 animate-spin" aria-hidden /> : Icon && <Icon className="size-4" aria-hidden />}
      {children}
      {Right && <Right className="size-4" aria-hidden />}
    </>
  )
}

export function Button({
  variant = 'primary',
  size = 'md',
  icon,
  iconRight,
  loading,
  className,
  children,
  disabled,
  ...rest
}: Common & { loading?: boolean } & ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type="button"
      className={cn(base, variants[variant], sizes[size], className)}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...rest}
    >
      <Inner icon={icon} iconRight={iconRight} loading={loading}>
        {children}
      </Inner>
    </button>
  )
}

export function ButtonLink({
  variant = 'primary',
  size = 'md',
  icon,
  iconRight,
  className,
  children,
  ...rest
}: Common & LinkProps) {
  return (
    <Link className={cn(base, variants[variant], sizes[size], className as string)} {...rest}>
      <Inner icon={icon} iconRight={iconRight}>
        {children}
      </Inner>
    </Link>
  )
}

export function IconButton({
  icon: Icon,
  label,
  className,
  active,
  size = 'md',
  ...rest
}: {
  icon: LucideIcon
  label: string
  active?: boolean
  size?: 'sm' | 'md'
} & ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className={cn(
        'inline-flex shrink-0 items-center justify-center rounded-md transition-colors duration-150 disabled:cursor-not-allowed disabled:opacity-40',
        size === 'sm' ? 'size-8' : 'size-10',
        active ? 'bg-mint text-teal-ink' : 'text-slate-ink hover:bg-mint-soft hover:text-teal-ink',
        className,
      )}
      {...rest}
    >
      <Icon className={size === 'sm' ? 'size-4' : 'size-[1.15rem]'} aria-hidden />
    </button>
  )
}
