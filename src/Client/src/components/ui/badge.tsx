import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'

export type BadgeVariant = 'neutral' | 'success' | 'danger' | 'warning' | 'info'

const VARIANTS: Record<BadgeVariant, string> = {
  neutral: 'bg-slate-100 text-slate-700 ring-slate-200',
  success: 'bg-teal-50 text-teal-800 ring-teal-200',
  danger: 'bg-rose-50 text-rose-700 ring-rose-200',
  warning: 'bg-amber-50 text-amber-800 ring-amber-200',
  info: 'bg-sky-50 text-sky-800 ring-sky-200',
}

interface BadgeProps {
  variant?: BadgeVariant
  children: ReactNode
  className?: string
  dot?: boolean
}

export function Badge({ variant = 'neutral', children, className, dot = false }: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex min-h-6 max-w-full items-center gap-1.5 overflow-hidden rounded-full px-2.5 py-0.5 text-[11px] font-semibold leading-4 tracking-[0.01em] ring-1 ring-inset',
        'whitespace-nowrap align-middle',
        VARIANTS[variant],
        className,
      )}
    >
      {dot && (
        <span aria-hidden="true" className="size-1.5 shrink-0 rounded-full bg-current opacity-75" />
      )}
      <span className="min-w-0 truncate">{children}</span>
    </span>
  )
}
