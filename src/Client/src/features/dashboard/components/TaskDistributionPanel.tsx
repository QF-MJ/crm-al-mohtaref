import { useTranslation } from 'react-i18next'
import { cn } from '@/lib/utils'
import { useNumberFormat } from '../lib/useNumberFormat'
import { STATUS_FILL, STATUS_ORDER } from '../lib/taskStatus'
import { DISTRIBUTION_KEYS, type KeyCount, type MyTaskDistribution } from '../types'
import { BarList } from './BarList'
import { Panel } from './Panel'

interface TaskDistributionPanelProps {
  data?: MyTaskDistribution
  openByType?: KeyCount[]
}

export function TaskDistributionPanel({ data, openByType }: TaskDistributionPanelProps) {
  const { t } = useTranslation()
  const { number, percent } = useNumberFormat()
  const types = (openByType ?? []).filter((item) => item.count > 0)

  return (
    <Panel title={t('dashboard.statusMix')} meta={t('dashboard.openAndLastWeek')}>
      {!data ? (
        <div className="space-y-3 p-5" aria-busy="true">
          <span className="ws-skeleton h-8 w-20 rounded-md" />
          <span className="ws-skeleton h-2.5 rounded-full" />
        </div>
      ) : (
        <div className="space-y-4 p-5">
          <div className="flex items-end justify-between gap-3">
            <div>
              <p className="text-xs text-muted-foreground">{t('dashboard.completionRate')}</p>
              <p className="mt-0.5 text-2xl font-bold tabular-nums text-foreground">
                {percent(data.completedPercentage)}
              </p>
            </div>
            <p className="text-xs text-muted-foreground">
              {data.totalCount > 0
                ? t('dashboard.tasksCount', { count: data.totalCount })
                : t('dashboard.noTasksMix')}
            </p>
          </div>
          <div
            aria-hidden="true"
            className="flex h-2 gap-0.5 overflow-hidden rounded-full bg-muted"
          >
            {STATUS_ORDER.map((status) => {
              const count = data[DISTRIBUTION_KEYS[status]]
              if (count === 0) return null
              return (
                <span
                  key={status}
                  className={cn('ws-grow h-full', STATUS_FILL[status])}
                  style={{ width: `${(count / data.totalCount) * 100}%` }}
                />
              )
            })}
          </div>
          <ul className="grid grid-cols-2 gap-x-5 gap-y-2.5">
            {STATUS_ORDER.map((status) => (
              <li key={status} className="flex items-center gap-2 text-[0.8125rem]">
                <span
                  aria-hidden="true"
                  className={cn('size-2 rounded-full', STATUS_FILL[status])}
                />
                <span className="flex-1 truncate text-muted-foreground">
                  {t(`tasks.status.${status}`)}
                </span>
                <span className="font-semibold tabular-nums text-foreground">
                  {number(data[DISTRIBUTION_KEYS[status]])}
                </span>
              </li>
            ))}
          </ul>
          {types.length > 0 && (
            <div className="border-t border-border pt-4">
              <BarList
                title={t('dashboard.openByType')}
                items={types.map(({ key, count }) => ({
                  key,
                  label: t(`tasks.type.${key}`, { defaultValue: key }),
                  value: count,
                }))}
              />
            </div>
          )}
        </div>
      )}
    </Panel>
  )
}
