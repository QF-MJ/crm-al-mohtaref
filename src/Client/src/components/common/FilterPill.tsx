import { useEffect, useLayoutEffect, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { useTranslation } from 'react-i18next'
import { Check, ChevronDown, Search, X, type LucideIcon } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

export interface FilterOption {
  value: string
  label: string
}

interface FilterPillProps {
  label: string
  icon?: LucideIcon
  /** Text shown after the label while the filter is applied */
  value?: string
  onClear?: () => void
  panelClassName?: string
  children: (close: () => void) => ReactNode
}

// One filter = one small button; its menu opens right under it.
export function FilterPill({
  label,
  icon: Icon,
  value,
  onClear,
  panelClassName,
  children,
}: FilterPillProps) {
  const { t } = useTranslation()
  const [open, setOpen] = useState(false)
  const rootRef = useRef<HTMLDivElement>(null)
  const panelRef = useRef<HTMLDivElement>(null)
  const active = Boolean(value)

  // The menu is portaled and fixed, so it never stretches or scrolls the page;
  // it lines up with the pill's start edge and flips if it would leave the screen.
  useLayoutEffect(() => {
    if (!open) return
    const place = () => {
      const trigger = rootRef.current?.getBoundingClientRect()
      const panel = panelRef.current
      if (!trigger || !panel) return
      const rtl = getComputedStyle(rootRef.current!).direction === 'rtl'
      const width = panel.offsetWidth
      const margin = 8
      let left = rtl ? trigger.right - width : trigger.left
      if (left < margin)
        left = rtl ? Math.min(trigger.left, window.innerWidth - width - margin) : margin
      if (left + width > window.innerWidth - margin) left = window.innerWidth - width - margin
      panel.style.left = `${Math.max(margin, left)}px`
      panel.style.top = `${trigger.bottom + 6}px`
    }
    place()
    window.addEventListener('resize', place)
    window.addEventListener('scroll', place, true)
    return () => {
      window.removeEventListener('resize', place)
      window.removeEventListener('scroll', place, true)
    }
  }, [open])

  useEffect(() => {
    if (!open) return
    const onPointerDown = (event: PointerEvent) => {
      const target = event.target as Node
      if (!rootRef.current?.contains(target) && !panelRef.current?.contains(target)) setOpen(false)
    }
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false)
    }
    document.addEventListener('pointerdown', onPointerDown)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('pointerdown', onPointerDown)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [open])

  return (
    <div ref={rootRef} className="relative">
      <div
        className={cn(
          'flex h-9 items-center rounded-full border text-sm transition-colors',
          active
            ? 'border-brand-accent/60 bg-brand-soft text-foreground'
            : 'border-border bg-card text-foreground/75 hover:border-input hover:bg-muted hover:text-foreground',
        )}
      >
        <button
          type="button"
          aria-expanded={open}
          aria-haspopup="dialog"
          onClick={() => setOpen((current) => !current)}
          className="flex h-full min-w-0 items-center gap-1.5 rounded-full px-3.5 outline-none focus-visible:ring-2 focus-visible:ring-ring/40"
        >
          {Icon && <Icon aria-hidden="true" className="size-3.5 shrink-0" />}
          <span className="whitespace-nowrap">{label}</span>
          {active && (
            <>
              <span aria-hidden="true" className="h-3.5 w-px bg-primary/25" />
              <span className="max-w-40 truncate font-semibold text-primary" dir="auto">
                {value}
              </span>
            </>
          )}
          {!active && (
            <ChevronDown
              aria-hidden="true"
              className={cn(
                'size-3.5 shrink-0 opacity-60 transition-transform duration-200',
                open && 'rotate-180',
              )}
            />
          )}
        </button>
        {active && onClear && (
          <button
            type="button"
            onClick={onClear}
            aria-label={`${t('shell.removeFilter')}: ${label}`}
            className="me-1.5 grid size-6 shrink-0 place-items-center rounded-full text-muted-foreground hover:bg-primary/10 hover:text-foreground"
          >
            <X aria-hidden="true" className="size-3.5" />
          </button>
        )}
      </div>
      {open &&
        createPortal(
          <div
            ref={panelRef}
            role="dialog"
            aria-label={label}
            dir={document.documentElement.dir || undefined}
            className={cn(
              'ui-panel-enter fixed start-auto z-50 w-64 overflow-hidden rounded-xl border border-border bg-card shadow-lg shadow-slate-900/8',
              panelClassName,
            )}
            style={{ left: -9999, top: -9999 }}
          >
            {children(() => setOpen(false))}
          </div>,
          document.body,
        )}
    </div>
  )
}

function OptionSearch({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  const { t } = useTranslation()
  return (
    <div className="relative border-b border-border">
      <Search
        aria-hidden="true"
        className="pointer-events-none absolute start-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground"
      />
      <input
        autoFocus
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={t('shell.searchOptions')}
        aria-label={t('shell.searchOptions')}
        className="h-9 w-full bg-transparent pe-2.5 ps-8 text-sm outline-none placeholder:text-muted-foreground"
      />
    </div>
  )
}

function useFiltered(options: FilterOption[], query: string) {
  const needle = query.trim().toLocaleLowerCase()
  return needle
    ? options.filter((option) => option.label.toLocaleLowerCase().includes(needle))
    : options
}

// Single choice; picking an option applies it and closes the menu.
export function OptionList({
  options,
  value,
  onSelect,
  searchable = options.length > 7,
}: {
  options: FilterOption[]
  value: string
  onSelect: (value: string) => void
  searchable?: boolean
}) {
  const { t } = useTranslation()
  const [query, setQuery] = useState('')
  const visible = useFiltered(options, query)

  return (
    <>
      {searchable && <OptionSearch value={query} onChange={setQuery} />}
      <ul role="listbox" className="max-h-64 overflow-y-auto p-1">
        {visible.length === 0 ? (
          <li className="px-2.5 py-3 text-center text-xs text-muted-foreground">
            {t('shell.noOptions')}
          </li>
        ) : (
          visible.map((option) => {
            const selected = option.value === value
            return (
              <li key={option.value || '__all'}>
                <button
                  type="button"
                  role="option"
                  aria-selected={selected}
                  onClick={() => onSelect(option.value)}
                  className={cn(
                    'flex h-9 w-full items-center gap-2 rounded-lg px-3 text-start text-sm hover:bg-muted',
                    selected ? 'font-semibold text-foreground' : 'text-foreground/80',
                  )}
                >
                  <span className="flex-1 truncate" dir="auto">
                    {option.label}
                  </span>
                  {selected && <Check aria-hidden="true" className="size-3.5 text-primary" />}
                </button>
              </li>
            )
          })
        )}
      </ul>
    </>
  )
}

// Several choices (tags): toggles apply right away, selected ones float to the top.
export function MultiOptionList({
  options,
  values,
  onChange,
}: {
  options: FilterOption[]
  values: string[]
  onChange: (values: string[]) => void
}) {
  const { t } = useTranslation()
  const [query, setQuery] = useState('')
  const visible = useFiltered(options, query)
  const ordered = [
    ...visible.filter((option) => values.includes(option.value)),
    ...visible.filter((option) => !values.includes(option.value)),
  ]

  const toggle = (value: string) =>
    onChange(values.includes(value) ? values.filter((item) => item !== value) : [...values, value])

  return (
    <>
      <OptionSearch value={query} onChange={setQuery} />
      <ul role="listbox" aria-multiselectable="true" className="max-h-64 overflow-y-auto p-1">
        {ordered.length === 0 ? (
          <li className="px-2.5 py-3 text-center text-xs text-muted-foreground">
            {t('shell.noOptions')}
          </li>
        ) : (
          ordered.map((option) => {
            const selected = values.includes(option.value)
            return (
              <li key={option.value}>
                <button
                  type="button"
                  role="option"
                  aria-selected={selected}
                  onClick={() => toggle(option.value)}
                  className="flex h-9 w-full items-center gap-2.5 rounded-lg px-3 text-start text-sm text-foreground/85 hover:bg-muted"
                >
                  <span
                    aria-hidden="true"
                    className={cn(
                      'grid size-4 shrink-0 place-items-center rounded border transition-colors',
                      selected
                        ? 'border-primary bg-primary text-primary-foreground'
                        : 'border-input bg-card',
                    )}
                  >
                    {selected && <Check className="size-3" />}
                  </span>
                  <span className="flex-1 truncate" dir="auto">
                    {option.label}
                  </span>
                </button>
              </li>
            )
          })
        )}
      </ul>
      {values.length > 0 && (
        <div className="flex items-center justify-between border-t border-border px-2.5 py-1.5 text-xs">
          <span className="text-muted-foreground">
            {t('shell.selectedCount', { count: values.length })}
          </span>
          <button
            type="button"
            onClick={() => onChange([])}
            className="font-medium text-primary hover:underline"
          >
            {t('shell.clear')}
          </button>
        </div>
      )}
    </>
  )
}

// Free-text filter (student name, phone, email…).
export function TextFilterForm({
  value,
  onApply,
  placeholder,
  dir,
}: {
  value: string
  onApply: (value: string) => void
  placeholder: string
  dir?: 'ltr' | 'rtl'
}) {
  const { t } = useTranslation()
  const [draft, setDraft] = useState(value)
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    onApply(draft.trim())
  }
  return (
    <form onSubmit={submit} className="space-y-2 p-2.5">
      <input
        autoFocus
        dir={dir}
        value={draft}
        onChange={(event) => setDraft(event.target.value)}
        placeholder={placeholder}
        aria-label={placeholder}
        className="h-9 w-full rounded-lg border border-input bg-card px-3 text-sm outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/30"
      />
      <Button type="submit" size="sm" className="w-full">
        {t('shell.apply')}
      </Button>
    </form>
  )
}

// Optional ghost button that resets every filter of a list.
export function ClearFiltersButton({ onClick }: { onClick: () => void }) {
  const { t } = useTranslation()
  return (
    <button
      type="button"
      onClick={onClick}
      className="h-9 rounded-full px-3 text-sm text-muted-foreground hover:bg-muted hover:text-foreground"
    >
      {t('shell.clearAll')}
    </button>
  )
}
