import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { ArrowLeft, ArrowRight } from 'lucide-react'

interface PageHeaderProps {
  title: string
  description?: string
  breadcrumb?: ReactNode
  actions?: ReactNode
  backTo?: string
  backLabel?: string
}

// Consistent page heading with an optional, clearly visible return action.
export function PageHeader({
  title,
  description,
  breadcrumb,
  actions,
  backTo,
  backLabel,
}: PageHeaderProps) {
  const { t, i18n } = useTranslation()
  const BackIcon = i18n.dir() === 'rtl' ? ArrowRight : ArrowLeft
  const resolvedBackLabel = backLabel || t('actions.back')

  return (
    <header className="flex flex-col gap-4 border-b border-border pb-4 sm:flex-row sm:items-end sm:justify-between">
      <div className="flex min-w-0 items-start gap-3">
        {backTo && (
          <Link
            to={backTo}
            aria-label={resolvedBackLabel}
            title={resolvedBackLabel}
            className="mt-1 inline-flex size-9 shrink-0 items-center justify-center rounded-xl border border-border bg-card text-muted-foreground shadow-sm transition-colors hover:bg-accent hover:text-accent-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
          >
            <BackIcon aria-hidden="true" className="size-4" />
          </Link>
        )}
        <div className="min-w-0">
          {breadcrumb && (
            <div className="mb-2 flex items-center gap-2">
              <span aria-hidden="true" className="h-3 w-0.5 rounded-full bg-primary" />
              <p className="text-xs font-medium text-muted-foreground">{breadcrumb}</p>
            </div>
          )}
          <h1 className="text-2xl font-bold leading-tight text-foreground sm:text-[1.75rem]">
            {title}
          </h1>
          {description && (
            <p className="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground">{description}</p>
          )}
        </div>
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </header>
  )
}
