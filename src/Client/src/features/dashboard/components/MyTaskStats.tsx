import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import {
  AlarmClock,
  CalendarRange,
  CircleCheck,
  ListChecks,
  ListTodo,
  type LucideIcon,
} from 'lucide-react'
import { paths } from '@/app/router/paths'
import { parseApiDate } from '@/features/tasks'
import { cn } from '@/lib/utils'
import type { MyTaskSummary, MyWeekTasks } from '../types'
import { CountUp } from './CountUp'

interface MyTaskStatsProps {
  summary?: MyTaskSummary
  week?: MyWeekTasks
}

export function MyTaskStats({ summary, week }: MyTaskStatsProps) {
  const { t, i18n } = useTranslation()
  const weekday = new Intl.DateTimeFormat(i18n.language, { weekday: 'narrow' })
  const overdue = summary?.overdueCount ?? 0

  return (
    <dl className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      <StatCard
        to={paths.tasks}
        icon={ListChecks}
        label={t('dashboard.openTasks')}
        value={summary?.openCount}
        className="ws-stat-lead"
        footer={t('dashboard.dueTodayCount', { count: summary?.dueTodayCount ?? 0 })}
      />
      <StatCard
        to={paths.tasks}
        icon={AlarmClock}
        label={t('dashboard.overdueTasks')}
        value={summary?.overdueCount}
        tone={overdue > 0 ? 'alert' : undefined}
        footer={
          overdue > 0 ? (
            <span className="flex items-center gap-1.5 text-rose-600">
              <span className="ws-ping size-1.5 rounded-full bg-rose-500" />
              {t('dashboard.needsAttention')}
            </span>
          ) : (
            <span className="flex items-center gap-1.5 text-teal-700">
              <CircleCheck aria-hidden="true" className="size-3.5" />
              {t('dashboard.allOnTrack')}
            </span>
          )
        }
      />
      <StatCard
        to={paths.tasks}
        icon={CalendarRange}
        label={t('dashboard.dueThisWeek')}
        value={week?.totalCount}
        aside={
          week && (
            <WeekBars
              values={week.days.map((day) => day.count)}
              labels={week.days.map((day) => {
                const date = parseApiDate(day.date)
                return date ? weekday.format(date) : ''
              })}
            />
          )
        }
        footer={t('dashboard.nextSevenDays')}
      />
      <StatCard
        to={paths.tasks}
        icon={ListTodo}
        label={t('dashboard.completedLastWeek')}
        value={summary?.completedLastWeekCount}
        footer={t('dashboard.byDueDate')}
      />
    </dl>
  )
}

function StatCard({
  to,
  icon: Icon,
  label,
  value,
  tone,
  footer,
  aside,
  className,
}: {
  to: string
  icon: LucideIcon
  label: string
  value?: number
  tone?: 'alert'
  footer?: ReactNode
  aside?: ReactNode
  className?: string
}) {
  return (
    <Link
      to={to}
      viewTransition
      className={cn(
        'ws-card-hover group relative flex flex-col overflow-hidden rounded-xl border border-border bg-card p-4 shadow-sm',
        tone === 'alert' && 'ws-stat-alert',
        className,
      )}
    >
      <div className="flex items-center gap-2">
        <span
          className={cn(
            'grid size-8 shrink-0 place-items-center rounded-lg transition-transform duration-300 group-hover:-rotate-6 group-hover:scale-105',
            tone === 'alert' ? 'bg-rose-50 text-rose-600' : 'bg-brand-soft text-primary',
          )}
        >
          <Icon aria-hidden="true" className="size-4" />
        </span>
        <dt className="text-[0.8125rem] font-medium text-muted-foreground">{label}</dt>
      </div>
      <div className="mt-3 flex items-end justify-between gap-3">
        <dd
          className={cn(
            'text-[2rem] font-bold leading-none tabular-nums',
            tone === 'alert' ? 'text-rose-600' : 'text-foreground',
          )}
        >
          {value === undefined ? (
            <span className="ws-skeleton h-8 w-14 rounded-md" />
          ) : (
            <CountUp value={value} />
          )}
        </dd>
        {aside}
      </div>
      {footer && (
        <p className="mt-3 border-t border-dashed border-border pt-2.5 text-xs text-muted-foreground">
          {footer}
        </p>
      )}
    </Link>
  )
}

// Seven small bars for the coming week
function WeekBars({ values, labels }: { values: number[]; labels: string[] }) {
  const max = Math.max(1, ...values)
  return (
    <div aria-hidden="true" className="flex items-end gap-1">
      {values.map((value, index) => (
        <span key={index} className="flex flex-col items-center gap-1">
          <span className="flex h-8 w-2 items-end overflow-hidden rounded-full bg-muted">
            <span
              className={cn(
                'ws-rise w-full rounded-full',
                index === 0 ? 'bg-primary' : 'bg-brand-accent',
              )}
              style={{
                height: `${value === 0 ? 0 : Math.max(18, (value / max) * 100)}%`,
                animationDelay: `${200 + index * 50}ms`,
              }}
            />
          </span>
          <span className="text-[0.6rem] leading-none text-muted-foreground">{labels[index]}</span>
        </span>
      ))}
    </div>
  )
}
