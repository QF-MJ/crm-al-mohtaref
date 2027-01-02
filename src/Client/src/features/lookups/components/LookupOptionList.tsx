import { useState, type KeyboardEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { Check, Search } from 'lucide-react'
import { cn } from '@/lib/utils'
import type { LookupOptions } from '../api/lookups.queries'
import type { LookupItem } from '../types'
import { LoadMoreButton } from './LoadMoreButton'

interface LookupOptionListProps {
  options: LookupOptions
  /** Picked ids */
  values: string[]
  onSelect: (item: LookupItem) => void
  multiple?: boolean
  /** Shown first while nothing is typed */
  pinned?: LookupItem[]
  /** Shows a footer with the count and a clear button */
  onClear?: () => void
}

// Search box and results of a paged lookup. Filtering happens on the server.
export function LookupOptionList({
  options,
  values,
  onSelect,
  multiple = false,
  pinned = [],
  onClear,
}: LookupOptionListProps) {
  const { t } = useTranslation()
  const [active, setActive] = useState(-1)

  const first = options.query.trim() ? [] : [...pinned, ...(multiple ? options.selected : [])]
  const firstIds = new Set(first.map((item) => item.id))
  const visible = [...first, ...options.items.filter((item) => !firstIds.has(item.id))]

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault()
      if (visible.length === 0) return
      const step = event.key === 'ArrowDown' ? 1 : -1
      const next = active < 0 && step < 0 ? visible.length - 1 : active + step
      const index = (next + visible.length) % visible.length
      setActive(index)
      document.getElementById(`lookup-option-${index}`)?.scrollIntoView({ block: 'nearest' })
    } else if (event.key === 'Enter') {
      event.preventDefault()
      const item = visible[active]
      if (item) onSelect(item)
    }
  }

  return (
    <>
      <div className="relative border-b border-border">
        <Search
          aria-hidden="true"
          className="pointer-events-none absolute start-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground"
        />
        <input
          autoFocus
          role="combobox"
          aria-expanded="true"
          aria-controls="lookup-options"
          aria-activedescendant={active >= 0 ? `lookup-option-${active}` : undefined}
          value={options.query}
          onChange={(event) => {
            setActive(-1)
            options.onQueryChange(event.target.value)
          }}
          onKeyDown={onKeyDown}
          placeholder={t('shell.searchOptions')}
          aria-label={t('shell.searchOptions')}
          className="h-9 w-full bg-transparent pe-2.5 ps-8 text-sm outline-none placeholder:text-muted-foreground"
        />
      </div>

      <div className="max-h-64 overflow-y-auto p-1" aria-busy={options.isSearching}>
        <ul id="lookup-options" role="listbox" aria-multiselectable={multiple || undefined}>
          {visible.map((item, index) => {
            const selected = values.includes(item.id)
            return (
              <li key={item.id || '__none'} role="presentation">
                <button
                  id={`lookup-option-${index}`}
                  type="button"
                  role="option"
                  tabIndex={-1}
                  aria-selected={selected}
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() => onSelect(item)}
                  className={cn(
                    'flex min-h-9 w-full items-center gap-2.5 rounded-lg px-3 py-1.5 text-start text-sm text-foreground/85 hover:bg-muted',
                    index === active && 'bg-muted',
                    selected && !multiple && 'font-semibold text-foreground',
                  )}
                >
                  {multiple && (
                    <span
                      aria-hidden="true"
                      className={cn(
                        'grid size-4 shrink-0 place-items-center rounded border',
                        selected
                          ? 'border-primary bg-primary text-primary-foreground'
                          : 'border-input bg-card',
                      )}
                    >
                      {selected && <Check className="size-3" />}
                    </span>
                  )}
                  <span className="flex-1 truncate" dir="auto">
                    {item.name}
                  </span>
                  {selected && !multiple && (
                    <Check aria-hidden="true" className="size-3.5 text-primary" />
                  )}
                </button>
              </li>
            )
          })}
        </ul>

        {options.isError ? (
          <p role="alert" className="px-2.5 py-3 text-center text-xs text-destructive">
            {t('shell.optionsFailed')}{' '}
            <button type="button" onClick={options.retry} className="font-medium underline">
              {t('actions.retry')}
            </button>
          </p>
        ) : options.isLoading || (options.isSearching && visible.length === 0) ? (
          <p className="px-2.5 py-3 text-center text-xs text-muted-foreground">
            {t('shell.loadingOptions')}
          </p>
        ) : visible.length === 0 ? (
          <p className="px-2.5 py-3 text-center text-xs text-muted-foreground">
            {t('shell.noOptions')}
          </p>
        ) : (
          <LoadMoreButton options={options} className="w-full" />
        )}
      </div>

      {onClear && values.length > 0 && (
        <div className="flex items-center justify-between border-t border-border px-2.5 py-1.5 text-xs">
          <span className="text-muted-foreground">
            {t('shell.selectedCount', { count: values.length })}
          </span>
          <button
            type="button"
            onClick={onClear}
            className="font-medium text-primary hover:underline"
          >
            {t('shell.clear')}
          </button>
        </div>
      )}
    </>
  )
}
