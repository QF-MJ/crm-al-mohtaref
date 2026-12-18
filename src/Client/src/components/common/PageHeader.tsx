import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { ArrowLeft, ArrowRight, type LucideIcon } from 'lucide-react'

interface PageHeaderProps {
  title: string
  description?: string
  breadcrumb?: ReactNode
  actions?: ReactNode
  backTo?: string
  backLabel?: string
  icon?: LucideIcon
}

// Compact page heading: small breadcrumb, icon + title, actions on the far side.
export function PageHeader({
  title,
  description,
  breadcrumb,
  actions,
  backTo,
  backLabel,
  icon: Icon,
}: PageHeaderProps) {
  const { t, i18n } = useTranslation()
  const BackIcon = i18n.dir() === 'rtl' ? ArrowRight : ArrowLeft
  const resolvedBackLabel = backLabel || t('actions.back')

  return (
    <header className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex min-w-0 items-center gap-3">
        {backTo && (
          <Link
            to={backTo}
            aria-label={resolvedBackLabel}
            title={resolvedBackLabel}
            className="inline-flex size-8 shrink-0 items-center justify-center rounded-md border border-border bg-card text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
          >
            <BackIcon aria-hidden="true" className="size-4" />
          </Link>
        )}
        {Icon && !backTo && (
          <span className="grid size-8 shrink-0 place-items-center rounded-md border border-border bg-card text-primary">
            <Icon aria-hidden="true" className="size-4" />
          </span>
        )}
        <div className="min-w-0">
          {breadcrumb && <p className="text-xs text-muted-foreground">{breadcrumb}</p>}
          <h1 className="truncate text-xl font-bold leading-snug text-foreground">{title}</h1>
          {description && (
            <p className="mt-0.5 max-w-2xl text-[13px] leading-6 text-muted-foreground">
              {description}
            </p>
          )}
        </div>
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </header>
  )
}
