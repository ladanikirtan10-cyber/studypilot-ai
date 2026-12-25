import { cn } from '@/lib/cn'

export function Avatar({ name, className }: { name: string; className?: string }) {
  const initials = name.trim().split(/\s+/).slice(0, 2).map((p) => p[0]?.toUpperCase()).join('')
  return (
    <span aria-hidden data-initials={initials || 'S'} className={cn('grid size-9 shrink-0 place-items-center rounded-full bg-gradient-to-br from-gold to-peach text-[0.8125rem] font-bold text-[#5c4413] before:content-[attr(data-initials)]', className)} />
  )
}
