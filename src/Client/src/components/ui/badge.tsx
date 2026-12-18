import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'

export type BadgeVariant = 'neutral' | 'success' | 'danger' | 'warning' | 'info'

// Neutral chip; the variant only colors the status dot
const DOTS: Record<BadgeVariant, string> = {
  neutral: 'bg-slate-400',
  success: 'bg-teal-600',
  danger: 'bg-rose-500',
  warning: 'bg-amber-500',
  info: 'bg-sky-500',
}

interface BadgeProps {
  variant?: BadgeVariant
  children: ReactNode
  className?: string
  dot?: boolean
}

export function Badge({ variant = 'neutral', children, className, dot }: BadgeProps) {
  const showDot = dot ?? variant !== 'neutral'
  return (
    <span
      className={cn(
        'inline-flex h-6 max-w-full items-center gap-1.5 overflow-hidden whitespace-nowrap rounded-md border border-border bg-card px-2 align-middle text-xs font-medium text-foreground/80',
        className,
      )}
    >
      {showDot && (
        <span aria-hidden="true" className={cn('size-1.5 shrink-0 rounded-full', DOTS[variant])} />
      )}
      <span className="flex min-w-0 items-center gap-1 truncate [&_svg]:size-3 [&_svg]:shrink-0">
        {children}
      </span>
    </span>
  )
}
