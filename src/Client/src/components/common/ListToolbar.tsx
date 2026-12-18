import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Search } from 'lucide-react'
import { cn } from '@/lib/utils'

// Bordered surface that holds a list's toolbar, table and pagination.
export function ListCard({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <section
      className={cn('overflow-hidden rounded-xl border border-border bg-card shadow-sm', className)}
    >
      {children}
    </section>
  )
}

export function ListToolbar({ children, end }: { children: ReactNode; end?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-center gap-2 border-b border-border px-4 py-3">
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
    <div className={cn('relative w-full sm:w-64', className)}>
      <Search
        aria-hidden="true"
        className="pointer-events-none absolute start-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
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
        className="peer h-9 w-full rounded-full border border-border bg-card pe-9 ps-9 text-sm outline-none transition-colors placeholder:text-muted-foreground hover:border-input focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/30"
      />
      <kbd
        aria-hidden="true"
        className="ws-kbd pointer-events-none absolute end-3 top-1/2 -translate-y-1/2 transition-opacity peer-focus:opacity-0"
      >
        /
      </kbd>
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

// Strip shown above the table while rows are selected.
export function SelectionBar({ children, count }: { children: ReactNode; count: ReactNode }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-primary/5 px-4 py-2.5">
      <p className="text-sm font-medium text-foreground">{count}</p>
      <div className="flex flex-wrap items-center gap-2">{children}</div>
    </div>
  )
}
