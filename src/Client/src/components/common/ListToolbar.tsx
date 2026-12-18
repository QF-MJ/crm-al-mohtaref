import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { ListFilter, Search, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

// Bordered surface that holds a list's toolbar, table and pagination.
export function ListCard({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <section className={cn('overflow-hidden rounded-lg border border-border bg-card', className)}>
      {children}
    </section>
  )
}

export function ListToolbar({ children, end }: { children: ReactNode; end?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-center gap-2 border-b border-border px-3 py-2.5">
      <div className="flex min-w-0 flex-1 basis-full flex-wrap items-center gap-2 sm:basis-auto">
        {children}
      </div>
      {end && <div className="flex flex-wrap items-center gap-2">{end}</div>}
    </div>
  )
}

interface ToolbarSearchProps {
  value: string
  onChange: (value: string) => void
  placeholder: string
  delay?: number
  className?: string
}

// Applies after a short pause; Enter applies right away.
export function ToolbarSearch({
  value,
  onChange,
  placeholder,
  delay = 400,
  className,
}: ToolbarSearchProps) {
  const [draft, setDraft] = useState(value)
  const [synced, setSynced] = useState(value)
  if (synced !== value) {
    setSynced(value)
    setDraft(value)
  }

  const onChangeRef = useRef(onChange)
  useEffect(() => {
    onChangeRef.current = onChange
  })

  useEffect(() => {
    if (draft.trim() === value.trim()) return
    const timer = window.setTimeout(() => onChangeRef.current(draft.trim()), delay)
    return () => window.clearTimeout(timer)
  }, [draft, value, delay])

  return (
    <div className={cn('relative w-full sm:w-60', className)}>
      <Search
        aria-hidden="true"
        className="pointer-events-none absolute start-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
      />
      <input
        type="search"
        value={draft}
        onChange={(event) => setDraft(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === 'Enter') {
            event.preventDefault()
            onChange(draft.trim())
          }
        }}
        placeholder={placeholder}
        aria-label={placeholder}
        className="h-8 w-full rounded-md border border-border bg-card pe-2.5 ps-8 text-[13px] outline-none transition-colors placeholder:text-muted-foreground hover:border-input focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/30"
      />
    </div>
  )
}

interface FilterPopoverProps {
  count: number
  children: ReactNode
  onApply: () => void
  onClear?: () => void
  onOpenChange?: (open: boolean) => void
  label?: string
  className?: string
}

// Filter button that opens a small form panel under it.
export function FilterPopover({
  count,
  children,
  onApply,
  onClear,
  onOpenChange,
  label,
  className,
}: FilterPopoverProps) {
  const { t } = useTranslation()
  const [open, setOpen] = useState(false)
  const rootRef = useRef<HTMLDivElement>(null)

  const setOpenState = (next: boolean) => {
    setOpen(next)
    onOpenChange?.(next)
  }
  const setOpenRef = useRef(setOpenState)
  useEffect(() => {
    setOpenRef.current = setOpenState
  })

  useEffect(() => {
    if (!open) return
    const onPointerDown = (event: PointerEvent) => {
      const target = event.target as HTMLElement
      // Select menus render in a portal; clicks there still belong to the panel
      if (rootRef.current?.contains(target) || target.closest('[role="listbox"]')) return
      setOpenRef.current(false)
    }
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !document.querySelector('[role="listbox"]')) {
        setOpenRef.current(false)
      }
    }
    document.addEventListener('pointerdown', onPointerDown)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('pointerdown', onPointerDown)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [open])

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    onApply()
    setOpenState(false)
  }

  return (
    <div ref={rootRef} className="relative">
      <Button
        type="button"
        variant="outline"
        aria-expanded={open}
        onClick={() => setOpenState(!open)}
        className={cn(count > 0 && 'border-primary/40 text-primary hover:text-primary')}
      >
        <ListFilter aria-hidden="true" />
        {label ?? t('shell.filter')}
        {count > 0 && (
          <span className="grid h-4 min-w-4 place-items-center rounded bg-primary px-1 text-[10px] font-bold leading-none text-primary-foreground">
            {count}
          </span>
        )}
      </Button>
      {open && (
        <form
          noValidate
          onSubmit={submit}
          className={cn(
            'ui-panel-enter absolute start-0 top-[calc(100%+0.375rem)] z-40 w-[min(24rem,calc(100vw-2rem))] rounded-lg border border-border bg-card shadow-xl shadow-slate-900/10',
            className,
          )}
        >
          <div className="max-h-[min(32rem,70vh)] space-y-3 overflow-y-auto p-3">{children}</div>
          <div className="flex items-center justify-between gap-2 border-t border-border px-3 py-2">
            {onClear ? (
              <Button type="button" variant="ghost" size="sm" onClick={onClear}>
                {t('shell.clearAll')}
              </Button>
            ) : (
              <span />
            )}
            <Button type="submit" size="sm">
              {t('shell.apply')}
            </Button>
          </div>
        </form>
      )}
    </div>
  )
}

// Labeled field row inside a filter panel.
export function FilterField({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="block space-y-1 text-xs font-medium text-muted-foreground">
      <span>{label}</span>
      {children}
    </label>
  )
}

export interface ActiveFilter {
  id: string
  label: string
  value: string
  onRemove: () => void
}

export function FilterChips({
  filters,
  onClearAll,
}: {
  filters: ActiveFilter[]
  onClearAll?: () => void
}) {
  const { t } = useTranslation()
  if (filters.length === 0) return null
  return (
    <div className="flex flex-wrap items-center gap-1.5 border-b border-border px-3 py-2">
      {filters.map((filter) => (
        <span
          key={filter.id}
          className="inline-flex h-6 max-w-full items-center gap-1 rounded-md border border-border bg-muted ps-2 pe-1 text-xs"
        >
          <span className="text-muted-foreground">{filter.label}:</span>
          <span className="max-w-40 truncate font-medium text-foreground" dir="auto">
            {filter.value}
          </span>
          <button
            type="button"
            onClick={filter.onRemove}
            aria-label={`${t('shell.clearAll')}: ${filter.label}`}
            className="grid size-4 place-items-center rounded text-muted-foreground hover:bg-card hover:text-foreground"
          >
            <X aria-hidden="true" className="size-3" />
          </button>
        </span>
      ))}
      {onClearAll && filters.length > 1 && (
        <button
          type="button"
          onClick={onClearAll}
          className="px-1 text-xs font-medium text-muted-foreground hover:text-foreground"
        >
          {t('shell.clearAll')}
        </button>
      )}
    </div>
  )
}

// Strip shown above the table while rows are selected.
export function SelectionBar({ children, count }: { children: ReactNode; count: ReactNode }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-primary/5 px-3 py-2">
      <p className="text-[13px] font-medium text-foreground">{count}</p>
      <div className="flex flex-wrap items-center gap-2">{children}</div>
    </div>
  )
}
