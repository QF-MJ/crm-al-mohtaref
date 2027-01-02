import { useTranslation } from 'react-i18next'
import { GraduationCap } from 'lucide-react'
import { EmptyState } from '@/components/common/EmptyState'
import { parseApiDate } from '@/features/tasks'
import { useNumberFormat } from '../lib/useNumberFormat'
import type { CoursesOverview } from '../types'
import { Figures } from './Figures'
import { Panel, PanelSkeleton } from './Panel'

export function CoursesPanel({ data }: { data?: CoursesOverview }) {
  const { t, i18n } = useTranslation()
  const { number, percent } = useNumberFormat()
  const dateFormat = new Intl.DateTimeFormat(i18n.language, { day: 'numeric', month: 'short' })
  const date = (value: string) => {
    const parsed = parseApiDate(value)
    return parsed ? dateFormat.format(parsed) : '—'
  }

  return (
    <Panel title={t('dashboard.courses.title')}>
      {!data ? (
        <PanelSkeleton />
      ) : (
        <>
          <Figures
            items={[
              { label: t('dashboard.courses.running'), value: number(data.runningCount) },
              { label: t('dashboard.courses.upcoming'), value: number(data.upcomingCount) },
              { label: t('dashboard.courses.finished'), value: number(data.finishedCount) },
              {
                label: t('dashboard.courses.seats'),
                value: number(data.availableSeats),
                hint: t('dashboard.courses.taken', {
                  value: number(data.enrolledCount),
                  total: number(data.capacity),
                }),
              },
            ]}
          />
          {data.items.length === 0 ? (
            <EmptyState
              icon={GraduationCap}
              title={t('dashboard.courses.empty')}
              description={t('dashboard.courses.emptyHint')}
            />
          ) : (
            <ul className="divide-y divide-border">
              {data.items.map((course) => (
                <li key={course.id} className="flex items-center gap-4 px-5 py-3">
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-semibold text-foreground">
                      {course.name}
                    </span>
                    <span className="block truncate text-xs text-muted-foreground">
                      {t('dashboard.courses.dates', {
                        from: date(course.startTime),
                        to: date(course.endTime),
                      })}
                    </span>
                  </span>
                  <span className="w-32 shrink-0 sm:w-44">
                    <span className="flex justify-between gap-2 text-xs tabular-nums">
                      <span className="text-muted-foreground">
                        {t('dashboard.courses.taken', {
                          value: number(course.enrolledCount),
                          total: number(course.maxCapacity),
                        })}
                      </span>
                      <span className="font-semibold text-foreground">
                        {percent(course.occupancyPercentage)}
                      </span>
                    </span>
                    <span aria-hidden="true" className="mt-1 block h-1.5 rounded-full bg-muted">
                      <span
                        className="ws-grow block h-full rounded-full bg-primary"
                        style={{ width: `${Math.min(100, course.occupancyPercentage)}%` }}
                      />
                    </span>
                  </span>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </Panel>
  )
}
