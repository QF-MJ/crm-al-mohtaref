import { useTranslation } from 'react-i18next'
import { useNumberFormat } from '../lib/useNumberFormat'

export interface BarItem {
  key: string
  label: string
  value: number
  hint?: string
}

// Horizontal bars compared to the largest value, each with its number beside it
export function BarList({ title, items }: { title: string; items: BarItem[] }) {
  const { t } = useTranslation()
  const format = useNumberFormat()
  const max = Math.max(0, ...items.map((item) => item.value))

  return (
    <div className="min-w-0">
      <h3 className="text-xs font-semibold text-muted-foreground">{title}</h3>
      {max === 0 ? (
        <p className="mt-3 text-[0.8125rem] text-muted-foreground">{t('dashboard.noData')}</p>
      ) : (
        <ul className="mt-3 space-y-2.5">
          {items.map((item) => (
            <li key={item.key} className="text-[0.8125rem]">
              <div className="flex items-baseline justify-between gap-3">
                <span className="truncate text-foreground">{item.label}</span>
                <span className="shrink-0 tabular-nums">
                  {item.hint && (
                    <span className="me-2 text-xs text-muted-foreground">{item.hint}</span>
                  )}
                  <span className="font-semibold text-foreground">{format.number(item.value)}</span>
                </span>
              </div>
              <div aria-hidden="true" className="mt-1 h-1.5 rounded-full bg-muted">
                {item.value > 0 && (
                  <div
                    className="ws-grow h-full min-w-1.5 rounded-full bg-primary"
                    style={{ width: `${(item.value / max) * 100}%` }}
                  />
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
