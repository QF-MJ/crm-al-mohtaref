import { useEffect, useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Search, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { cn } from '@/lib/utils'

// Search box that applies after the user stops typing
export function DebouncedSearch({
  value,
  onChange,
  placeholder,
  delay = 400,
  className,
  dir,
}: {
  value: string
  onChange: (value: string) => void
  placeholder: string
  delay?: number
  className?: string
  dir?: 'ltr' | 'rtl'
}) {
  const [draft, setDraft] = useState(value)
  const [synced, setSynced] = useState(value)
  if (synced !== value) {
    setSynced(value)
    setDraft(value)
  }

  useEffect(() => {
    if (draft === value) return
    const id = window.setTimeout(() => onChange(draft), delay)
    return () => window.clearTimeout(id)
  }, [draft, value, delay, onChange])

  return (
    <div className={cn('relative w-full sm:w-72', className)}>
      <Search
        aria-hidden="true"
        className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
      />
      <Input
        type="search"
        dir={dir}
        value={draft}
        aria-label={placeholder}
        placeholder={placeholder}
        onChange={(event) => setDraft(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === 'Enter') onChange(draft)
        }}
        className="h-9 ps-9"
      />
    </div>
  )
}

export interface ActiveFilter {
  id: string
  label: string
  value: string
  onRemove: () => void
}

// Applied filters as removable chips
export function FilterChips({
  filters,
  onClearAll,
}: {
  filters: ActiveFilter[]
  onClearAll: () => void
}) {
  const { t } = useTranslation()
  if (filters.length === 0) return null
  return (
    <div className="flex flex-wrap items-center gap-1.5 border-b border-border bg-muted/30 px-3 py-2.5 sm:px-4">
      {filters.map((filter) => (
        <span
          key={filter.id}
          className="inline-flex h-7 max-w-full items-center gap-1.5 rounded-full border border-border bg-card ps-3 pe-1 text-xs shadow-card"
        >
          <span className="text-muted-foreground">{filter.label}:</span>
          <span className="max-w-48 truncate font-semibold" dir="auto">
            {filter.value}
          </span>
          <button
            type="button"
            onClick={filter.onRemove}
            aria-label={t('table.removeFilter', { name: filter.label })}
            className="grid size-5 place-items-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
          >
            <X aria-hidden="true" className="size-3" />
          </button>
        </span>
      ))}
      <Button
        type="button"
        variant="link"
        size="sm"
        onClick={onClearAll}
        className="h-7 px-2 text-xs"
      >
        {t('table.clearAll')}
      </Button>
    </div>
  )
}

// Floating bar for bulk actions on selected rows
export function BulkActionBar({
  count,
  children,
  note,
  onClear,
}: {
  count: number
  children?: ReactNode
  note?: ReactNode
  onClear: () => void
}) {
  const { t } = useTranslation()
  if (count === 0) return null
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-5 z-40 flex justify-center px-4 lg:ps-[var(--sidebar-offset,0px)]">
      <div
        role="region"
        aria-label={t('table.bulkActions')}
        className="ui-panel-enter pointer-events-auto flex max-w-full flex-wrap items-center gap-3 rounded-2xl border border-sidebar-border bg-sidebar px-4 py-2.5 text-sidebar-foreground shadow-float"
      >
        <span className="flex items-center gap-2 text-sm font-semibold">
          <span className="grid h-6 min-w-6 place-items-center rounded-md bg-sidebar-primary px-1.5 text-xs font-bold text-[#06201d]">
            {count}
          </span>
          {t('table.selected')}
        </span>
        {note && <span className="text-xs text-highlight">{note}</span>}
        <span className="h-5 w-px bg-sidebar-border" aria-hidden="true" />
        <div className="flex flex-wrap items-center gap-2">{children}</div>
        <button
          type="button"
          onClick={onClear}
          aria-label={t('table.clearSelection')}
          title={t('table.clearSelection')}
          className="grid size-8 place-items-center rounded-lg text-sidebar-muted transition-colors hover:bg-sidebar-accent hover:text-sidebar-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sidebar-primary/60"
        >
          <X aria-hidden="true" className="size-4" />
        </button>
      </div>
    </div>
  )
}
