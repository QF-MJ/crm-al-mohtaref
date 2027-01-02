import { cn } from '@/lib/utils'

export interface Figure {
  label: string
  value: string
  hint?: string
  alert?: boolean
}

// A row of plain numbers split by hairlines
export function Figures({ items }: { items: Figure[] }) {
  return (
    <dl className="grid grid-cols-2 gap-px border-b border-border bg-border @xl:grid-cols-4">
      {items.map((item) => (
        <div key={item.label} className="min-w-0 bg-card px-5 py-3.5">
          <dt className="truncate text-xs text-muted-foreground">{item.label}</dt>
          <dd
            className={cn(
              'mt-1 truncate text-xl font-bold tabular-nums',
              item.alert ? 'text-rose-600' : 'text-foreground',
            )}
          >
            {item.value}
          </dd>
          {item.hint && <dd className="mt-0.5 text-xs text-muted-foreground">{item.hint}</dd>}
        </div>
      ))}
    </dl>
  )
}
