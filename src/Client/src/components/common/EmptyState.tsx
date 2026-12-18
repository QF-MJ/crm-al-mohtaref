import type { LucideIcon } from 'lucide-react'
import { Inbox } from 'lucide-react'
import type { ReactNode } from 'react'

interface EmptyStateProps {
  title: string
  description?: string
  icon?: LucideIcon
  action?: ReactNode
}

export function EmptyState({ title, description, icon: Icon = Inbox, action }: EmptyStateProps) {
  return (
    <div className="ws-empty flex flex-col items-center justify-center gap-2 px-6 py-14 text-center">
      <span className="relative mb-2 grid size-14 place-items-center rounded-2xl bg-brand-soft text-primary ring-8 ring-brand-softer">
        <Icon aria-hidden="true" className="size-6" />
      </span>
      <p className="text-[0.95rem] font-semibold text-foreground">{title}</p>
      {description && (
        <p className="max-w-sm text-sm leading-6 text-muted-foreground">{description}</p>
      )}
      {action && <div className="mt-2">{action}</div>}
    </div>
  )
}
