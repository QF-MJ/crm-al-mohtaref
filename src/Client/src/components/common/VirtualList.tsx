import { useRef, type ReactNode } from 'react'
import { useVirtualizer } from '@tanstack/react-virtual'
import { cn } from '@/lib/utils'

interface VirtualListProps<T> {
  items: T[]
  getKey: (item: T, index: number) => string | number
  renderItem: (item: T, index: number) => ReactNode
  /** First guess per row; real heights are measured after render */
  estimateSize?: number
  overscan?: number
  /** Height of the scroll surface */
  maxHeight?: number
  /** Restores the scroll position when the list remounts (sessionStorage) */
  snapshotKey?: string
  /** Sticky content above the rows, e.g. column labels */
  header?: ReactNode
  label?: string
  className?: string
}

function readOffset(key?: string) {
  if (!key) return 0
  const value = Number(sessionStorage.getItem(`vlist:${key}`))
  return Number.isFinite(value) ? value : 0
}

// Element-scrolled list that renders only visible rows plus overscan.
// The product owns the markup: rows come from renderItem.
export function VirtualList<T>({
  items,
  getKey,
  renderItem,
  estimateSize = 56,
  overscan = 8,
  maxHeight = 480,
  snapshotKey,
  header,
  label,
  className,
}: VirtualListProps<T>) {
  const scrollRef = useRef<HTMLDivElement>(null)

  // TanStack Virtual returns non-memoizable functions; this component does not memoize them
  // eslint-disable-next-line react-hooks/incompatible-library
  const virtualizer = useVirtualizer({
    count: items.length,
    getScrollElement: () => scrollRef.current,
    estimateSize: () => estimateSize,
    overscan,
    getItemKey: (index) => getKey(items[index], index),
    initialOffset: () => readOffset(snapshotKey),
  })

  const rows = virtualizer.getVirtualItems()

  return (
    <div
      ref={scrollRef}
      className={cn('overflow-y-auto overscroll-contain [scrollbar-width:thin]', className)}
      style={{ maxHeight }}
      onScroll={(event) => {
        if (snapshotKey)
          sessionStorage.setItem(`vlist:${snapshotKey}`, String(event.currentTarget.scrollTop))
      }}
    >
      {header && <div className="sticky top-0 z-10">{header}</div>}
      <div
        role="list"
        aria-label={label}
        className="relative w-full"
        style={{ height: virtualizer.getTotalSize() }}
      >
        {rows.map((row) => (
          <div
            key={row.key}
            role="listitem"
            data-index={row.index}
            ref={virtualizer.measureElement}
            className="absolute inset-x-0 top-0"
            style={{ transform: `translateY(${row.start}px)` }}
          >
            {renderItem(items[row.index], row.index)}
          </div>
        ))}
      </div>
    </div>
  )
}
