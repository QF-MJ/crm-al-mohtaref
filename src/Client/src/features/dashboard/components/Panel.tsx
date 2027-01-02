import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { ArrowUpRight } from 'lucide-react'

interface PanelProps {
  title: string
  meta?: string
  action?: ReactNode
  children: ReactNode
}

export function Panel({ title, meta, action, children }: PanelProps) {
  return (
    <section className="@container overflow-hidden rounded-xl border border-border bg-card shadow-sm">
      <div className="flex min-h-13 items-center justify-between gap-3 border-b border-border px-5 py-2.5">
        <div className="flex flex-wrap items-baseline gap-x-2">
          <h2 className="text-[0.95rem] font-semibold text-foreground">{title}</h2>
          {meta && <span className="text-xs text-muted-foreground">{meta}</span>}
        </div>
        {action}
      </div>
      {children}
    </section>
  )
}

export function ViewAllLink({ to }: { to: string }) {
  const { t } = useTranslation()
  return (
    <Link
      to={to}
      viewTransition
      className="ws-arrow-link inline-flex shrink-0 items-center gap-1 rounded-md px-2 py-1 text-sm font-medium text-primary hover:bg-brand-softer"
    >
      {t('dashboard.viewAll')}
      <ArrowUpRight aria-hidden="true" className="size-4 rtl:-scale-x-100" />
    </Link>
  )
}

export function ListSkeleton({ rows = 4 }: { rows?: number }) {
  return (
    <ul className="divide-y divide-border" aria-busy="true">
      {Array.from({ length: rows }, (_, index) => (
        <li key={index} className="flex items-center gap-3.5 px-5 py-3.5">
          <span className="ws-skeleton h-10 w-11 rounded-lg" />
          <span className="flex-1 space-y-2">
            <span className="ws-skeleton h-3 w-2/3 rounded" />
            <span className="ws-skeleton h-2.5 w-1/3 rounded" />
          </span>
          <span className="ws-skeleton h-5 w-16 rounded-full" />
        </li>
      ))}
    </ul>
  )
}

export function PanelSkeleton() {
  return (
    <div className="grid gap-4 p-5 sm:grid-cols-4" aria-busy="true">
      {Array.from({ length: 4 }, (_, index) => (
        <span key={index} className="ws-skeleton h-12 rounded-md" />
      ))}
      <span className="ws-skeleton h-28 rounded-md sm:col-span-4" />
    </div>
  )
}
