import type { ReactNode } from 'react'
import { AlertCircle, AlertTriangle, Info } from 'lucide-react'
import { cn } from '@/lib/utils'

export function StepFooter({ children }: { children: ReactNode }) {
  return (
    <div className="flex flex-wrap items-center justify-end gap-2 border-t border-slate-100 pt-4">
      {children}
    </div>
  )
}

export function BadgeLine({ icon, children }: { icon: ReactNode; children: ReactNode }) {
  return (
    <p className="inline-flex items-center gap-1.5 rounded-full bg-white px-2.5 py-1 text-xs font-medium text-teal-800 ring-1 ring-inset ring-teal-200">
      {icon}
      {children}
    </p>
  )
}

const NOTICE_STYLES = {
  error: 'border-rose-200 bg-rose-50 text-rose-800',
  warning: 'border-amber-200 bg-amber-50 text-amber-900',
  info: 'border-slate-200 bg-slate-50 text-slate-600',
} as const

const NOTICE_ICONS = {
  error: AlertCircle,
  warning: AlertTriangle,
  info: Info,
} as const

export function Notice({
  tone,
  children,
  className,
}: {
  tone: keyof typeof NOTICE_STYLES
  children: ReactNode
  className?: string
}) {
  const Icon = NOTICE_ICONS[tone]
  return (
    <div
      role={tone === 'error' ? 'alert' : undefined}
      className={cn(
        'flex items-start gap-2 rounded-xl border px-3 py-2.5 text-sm leading-6',
        NOTICE_STYLES[tone],
        className,
      )}
    >
      <Icon aria-hidden="true" className="mt-1 size-4 shrink-0" />
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  )
}
