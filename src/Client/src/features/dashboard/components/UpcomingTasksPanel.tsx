import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { CircleCheck } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { EmptyState } from '@/components/common/EmptyState'
import { paths } from '@/app/router/paths'
import { parseApiDate, statusFromName, typeFromName } from '@/features/tasks'
import { cn } from '@/lib/utils'
import { STATUS_FILL } from '../lib/taskStatus'
import type { DashboardTask } from '../types'
import { ListSkeleton, Panel, ViewAllLink } from './Panel'

function startOfDay(date: Date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate())
}

// Whole days from today to the due date (negative = late)
function daysUntil(value: string) {
  const due = parseApiDate(value)
  if (!due) return undefined
  return Math.round((startOfDay(due).getTime() - startOfDay(new Date()).getTime()) / 86_400_000)
}

export function UpcomingTasksPanel({ tasks }: { tasks?: DashboardTask[] }) {
  const { t } = useTranslation()
  return (
    <Panel title={t('dashboard.upcomingTasks')} action={<ViewAllLink to={paths.tasks} />}>
      {!tasks ? (
        <ListSkeleton />
      ) : tasks.length === 0 ? (
        <EmptyState
          icon={CircleCheck}
          title={t('dashboard.noUpcoming')}
          description={t('dashboard.noUpcomingHint')}
        />
      ) : (
        <ul className="divide-y divide-border">
          {tasks.map((task) => (
            <UpcomingTask key={task.id} task={task} />
          ))}
        </ul>
      )}
    </Panel>
  )
}

function UpcomingTask({ task }: { task: DashboardTask }) {
  const { t, i18n } = useTranslation()
  const days = daysUntil(task.endTime)
  const date = parseApiDate(task.endTime)
  const status = statusFromName(task.status)
  const type = typeFromName(task.type)
  const due =
    days === undefined
      ? { label: t('dashboard.noDue'), tone: 'neutral' as const }
      : days < 0
        ? { label: t('dashboard.overdueBy', { count: -days }), tone: 'danger' as const }
        : days === 0
          ? { label: t('dashboard.dueToday'), tone: 'warning' as const }
          : days === 1
            ? { label: t('dashboard.dueTomorrow'), tone: 'info' as const }
            : { label: t('dashboard.dueIn', { count: days }), tone: 'neutral' as const }

  return (
    <li>
      <Link
        to={paths.task(task.id)}
        viewTransition
        className="ws-row-link flex items-center gap-3.5 px-5 py-3"
      >
        {/* Calendar chip */}
        <span
          className={cn(
            'flex w-11 shrink-0 flex-col items-center rounded-lg border py-1 leading-none',
            due.tone === 'danger'
              ? 'border-rose-200 bg-rose-50 text-rose-700'
              : due.tone === 'warning'
                ? 'border-amber-200 bg-amber-50 text-amber-800'
                : 'border-border bg-card text-foreground',
          )}
        >
          <span className="text-[0.6rem] font-medium opacity-70">
            {date ? new Intl.DateTimeFormat(i18n.language, { month: 'short' }).format(date) : '—'}
          </span>
          <span className="mt-0.5 text-base font-bold tabular-nums">
            {date ? date.getDate() : '·'}
          </span>
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-semibold text-foreground">{task.title}</span>
          <span className="mt-0.5 flex items-center gap-1.5 truncate text-xs text-muted-foreground">
            {status && (
              <span
                aria-hidden="true"
                className={cn('size-1.5 shrink-0 rounded-full', STATUS_FILL[status])}
              />
            )}
            {status ? t(`tasks.status.${status}`) : task.status}
            <span aria-hidden="true">·</span>
            {type ? t(`tasks.type.${type}`) : task.type}
          </span>
        </span>
        <Badge variant={due.tone} dot={false}>
          {due.label}
        </Badge>
      </Link>
    </li>
  )
}
