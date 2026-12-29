import { useEffect, useMemo, useRef, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import {
  AlarmClock,
  ArrowUpRight,
  CalendarDays,
  CalendarRange,
  CircleCheck,
  Headset,
  ListChecks,
  ListPlus,
  Megaphone,
  ShieldCheck,
  Upload,
  type LucideIcon,
} from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { buttonVariants } from '@/components/ui/button'
import { EmptyState } from '@/components/common/EmptyState'
import { paths } from '@/app/router/paths'
import { cn } from '@/lib/utils'
import { useAccess } from '@/permissions/useAccess'
import { useAuthStore } from '@/stores/auth.store'
import {
  parseApiDate,
  statusFromName,
  useTasks,
  type TaskListItem,
  type TaskStatusValue,
} from '@/features/tasks'
import { useBudgetFormatter, useCampaigns } from '@/features/campaigns'

const OPEN_STATUSES: TaskStatusValue[] = ['Pending', 'InProgress', 'OnHold']
const STATUS_ORDER: TaskStatusValue[] = [
  'Pending',
  'InProgress',
  'OnHold',
  'Completed',
  'Cancelled',
]
const STATUS_FILL: Record<TaskStatusValue, string> = {
  Pending: 'bg-slate-400',
  InProgress: 'bg-sky-500',
  OnHold: 'bg-amber-500',
  Completed: 'bg-teal-600',
  Cancelled: 'bg-rose-500',
}

function startOfDay(date: Date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate())
}

// Whole days from today to the due date (negative = late)
function daysUntil(value: string) {
  const due = parseApiDate(value)
  if (!due) return undefined
  return Math.round((startOfDay(due).getTime() - startOfDay(new Date()).getTime()) / 86_400_000)
}

export function DashboardPage() {
  const { t, i18n } = useTranslation()
  const access = useAccess()
  const user = useAuthStore((state) => state.user)
  const name = user?.fullName?.trim() || t('account.unknownUser')
  const canTasks = access.can('tasks.view')
  const canCampaigns = access.can('campaigns.view')
  const formatBudget = useBudgetFormatter()

  const tasksQuery = useTasks(
    { pageNumber: 1, assignedToUserId: user?.id, groupBySubTask: false },
    canTasks && Boolean(user?.id),
  )
  const campaignsQuery = useCampaigns({ pageNumber: 1, status: 'InProgress' }, canCampaigns)

  const tasks = useMemo(() => tasksQuery.data?.tasks ?? [], [tasksQuery.data])
  const openTasks = useMemo(
    () =>
      tasks
        .filter((task) => OPEN_STATUSES.includes(statusFromName(task.statusName) ?? 'Pending'))
        .sort(
          (a, b) =>
            (parseApiDate(a.endTime)?.getTime() ?? Infinity) -
            (parseApiDate(b.endTime)?.getTime() ?? Infinity),
        ),
    [tasks],
  )
  const overdue = openTasks.filter((task) => (daysUntil(task.endTime) ?? 1) < 0).length

  // Open tasks due on each of the next 7 days (today first)
  const week = useMemo(() => {
    const days = Array.from({ length: 7 }, () => 0)
    for (const task of openTasks) {
      const diff = daysUntil(task.endTime)
      if (diff !== undefined && diff >= 0 && diff < 7) days[diff] += 1
    }
    return days
  }, [openTasks])
  const thisWeek = week.reduce((sum, value) => sum + value, 0)

  const statusCounts = useMemo(() => {
    const counts = new Map<TaskStatusValue, number>()
    for (const task of tasks) {
      const status = statusFromName(task.statusName)
      if (status) counts.set(status, (counts.get(status) ?? 0) + 1)
    }
    return counts
  }, [tasks])
  const completion = tasks.length
    ? Math.round(((statusCounts.get('Completed') ?? 0) / tasks.length) * 100)
    : 0

  const campaignItems = campaignsQuery.data?.items ?? []
  const campaigns = campaignItems.slice(0, 5)
  const totalBudget = campaignItems.reduce((sum, item) => sum + (item.budget ?? 0), 0)

  const now = new Date()
  const greeting = now.getHours() < 12 ? 'dashboard.goodMorning' : 'dashboard.goodEvening'
  const today = new Intl.DateTimeFormat(i18n.language, {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  }).format(now)
  const weekdayFormat = new Intl.DateTimeFormat(i18n.language, { weekday: 'narrow' })
  const loadingTasks = tasksQuery.isLoading

  return (
    <section className="ws-stagger space-y-5">
      <header className="flex flex-col gap-4 border-b border-border pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <p className="flex items-center gap-1.5 text-xs font-semibold text-primary">
            <CalendarDays aria-hidden="true" className="size-3.5" />
            {today}
          </p>
          <h1 className="mt-1.5 text-[1.625rem] font-bold leading-tight text-foreground" dir="auto">
            {t(greeting, { name })}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">{t('dashboard.todayLine')}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {access.can('campaigns.create') && (
            <Link
              to={paths.campaignsNew}
              viewTransition
              className={buttonVariants({ variant: 'outline' })}
            >
              <Megaphone aria-hidden="true" />
              {t('shell.newCampaign')}
            </Link>
          )}
          {access.can('contacts.import') && (
            <Link
              to={paths.clientsImport}
              viewTransition
              className={buttonVariants({ variant: 'outline' })}
            >
              <Upload aria-hidden="true" />
              {t('shell.importClients')}
            </Link>
          )}
          {access.can('issues.create') && (
            <Link
              to={paths.issuesNew}
              viewTransition
              className={buttonVariants({
                variant: access.can('tasks.create') ? 'outline' : 'default',
              })}
            >
              <Headset aria-hidden="true" />
              {t('shell.newIssue')}
            </Link>
          )}
          {access.can('tasks.create') && (
            <Link to={paths.taskNew} viewTransition className={buttonVariants()}>
              <ListPlus aria-hidden="true" />
              {t('shell.newTask')}
            </Link>
          )}
        </div>
      </header>

      {(canTasks || canCampaigns) && (
        <dl className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {canTasks && (
            <>
              {/* Lead card: the day's main number */}
              <StatCard
                to={paths.tasks}
                icon={ListChecks}
                label={t('dashboard.openTasks')}
                value={loadingTasks ? undefined : openTasks.length}
                className="ws-stat-lead"
                footer={t('dashboard.ofTotal', { count: tasks.length })}
              />
              <StatCard
                to={paths.tasks}
                icon={AlarmClock}
                label={t('dashboard.overdueTasks')}
                value={loadingTasks ? undefined : overdue}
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
                value={loadingTasks ? undefined : thisWeek}
                aside={
                  !loadingTasks && (
                    <WeekBars
                      values={week}
                      labels={week.map((_, index) =>
                        weekdayFormat.format(new Date(now.getTime() + index * 86_400_000)),
                      )}
                    />
                  )
                }
                footer={t('dashboard.nextSevenDays')}
              />
            </>
          )}
          {canCampaigns && (
            <StatCard
              to={paths.campaigns}
              icon={Megaphone}
              label={t('dashboard.activeCampaigns')}
              value={campaignsQuery.isLoading ? undefined : campaignItems.length}
              footer={
                campaignsQuery.isLoading
                  ? undefined
                  : t('dashboard.totalBudget', { value: formatBudget(totalBudget) })
              }
            />
          )}
        </dl>
      )}

      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1.65fr)_minmax(0,1fr)]">
        {canTasks && (
          <Panel
            title={t('dashboard.upcomingTasks')}
            meta={loadingTasks ? undefined : t('dashboard.tasksCount', { count: openTasks.length })}
            action={
              <Link
                to={paths.tasks}
                viewTransition
                className="ws-arrow-link inline-flex items-center gap-1 rounded-md px-2 py-1 text-sm font-medium text-primary hover:bg-brand-softer"
              >
                {t('dashboard.viewAll')}
                <ArrowUpRight aria-hidden="true" className="size-4 rtl:-scale-x-100" />
              </Link>
            }
          >
            {loadingTasks ? (
              <ListSkeleton />
            ) : openTasks.length === 0 ? (
              <EmptyState
                icon={CircleCheck}
                title={t('dashboard.noUpcoming')}
                description={t('dashboard.noUpcomingHint')}
              />
            ) : (
              <ul className="divide-y divide-border">
                {openTasks.slice(0, 6).map((task) => (
                  <UpcomingTask key={task.id} task={task} />
                ))}
              </ul>
            )}
          </Panel>
        )}

        <div className="space-y-4">
          {canTasks && (
            <Panel title={t('dashboard.statusMix')}>
              {loadingTasks ? (
                <div className="space-y-3 p-5">
                  <span className="ws-skeleton h-8 w-20 rounded-md" />
                  <span className="ws-skeleton h-2.5 rounded-full" />
                </div>
              ) : (
                <div className="space-y-4 p-5">
                  <div className="flex items-end justify-between gap-3">
                    <div>
                      <p className="text-xs text-muted-foreground">
                        {t('dashboard.completionRate')}
                      </p>
                      <p className="mt-0.5 text-2xl font-bold tabular-nums text-foreground">
                        <CountUp value={completion} />%
                      </p>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {tasks.length > 0
                        ? t('dashboard.tasksCount', { count: tasks.length })
                        : t('dashboard.noTasksMix')}
                    </p>
                  </div>
                  <div className="flex h-2 gap-0.5 overflow-hidden rounded-full bg-muted">
                    {STATUS_ORDER.map((status) => {
                      const count = statusCounts.get(status) ?? 0
                      if (count === 0) return null
                      return (
                        <span
                          key={status}
                          className={cn('ws-grow h-full', STATUS_FILL[status])}
                          style={{ width: `${(count / tasks.length) * 100}%` }}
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
                          {statusCounts.get(status) ?? 0}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </Panel>
          )}

          {canCampaigns && (
            <Panel
              title={t('dashboard.runningCampaigns')}
              action={
                <Link
                  to={paths.campaigns}
                  viewTransition
                  className="ws-arrow-link inline-flex items-center gap-1 rounded-md px-2 py-1 text-sm font-medium text-primary hover:bg-brand-softer"
                >
                  {t('dashboard.viewAll')}
                  <ArrowUpRight aria-hidden="true" className="size-4 rtl:-scale-x-100" />
                </Link>
              }
            >
              {campaignsQuery.isLoading ? (
                <ListSkeleton rows={3} />
              ) : campaigns.length === 0 ? (
                <EmptyState
                  icon={Megaphone}
                  title={t('dashboard.noCampaigns')}
                  description={t('dashboard.noCampaignsHint')}
                />
              ) : (
                <ul className="divide-y divide-border">
                  {campaigns.map((campaign) => (
                    <li key={campaign.id}>
                      <Link
                        to={paths.campaign(campaign.id)}
                        viewTransition
                        className="ws-row-link flex items-center gap-3 px-5 py-3"
                      >
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-sm font-semibold text-foreground">
                            {campaign.title}
                          </span>
                          <span className="block truncate text-xs text-muted-foreground">
                            {campaign.trackName}
                          </span>
                        </span>
                        <span className="shrink-0 rounded-md bg-muted px-2 py-1 text-xs font-semibold tabular-nums text-foreground/80">
                          {formatBudget(campaign.budget)}
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </Panel>
          )}

          <Panel title={t('dashboard.yourAccess')}>
            <div className="space-y-4 p-5">
              <dl className="grid grid-cols-2 gap-3">
                <div className="rounded-lg bg-muted/70 p-3">
                  <dt className="text-xs text-muted-foreground">{t('dashboard.accessLevel')}</dt>
                  <dd className="mt-1 flex items-center gap-1.5 text-sm font-semibold text-foreground">
                    <ShieldCheck aria-hidden="true" className="size-4 text-primary" />
                    {access.isAdmin
                      ? t('permissions.levelAdmin')
                      : access.isManager
                        ? t('permissions.levelManager')
                        : t('permissions.levelEmployee')}
                  </dd>
                </div>
                <div className="rounded-lg bg-muted/70 p-3">
                  <dt className="text-xs text-muted-foreground">{t('dashboard.scope')}</dt>
                  <dd className="mt-1 text-sm font-semibold text-foreground">
                    {access.isAdmin
                      ? t('dashboard.scopeAll')
                      : access.managerDepartments.length > 0
                        ? access.managerDepartments.join('، ')
                        : t('dashboard.scopeOwn')}
                  </dd>
                </div>
              </dl>
              <div className="flex flex-wrap gap-1.5">
                {access.pairs.length === 0 ? (
                  <Badge variant="warning">{t('permissions.none')}</Badge>
                ) : (
                  access.pairs.map((pair) => (
                    <Badge
                      key={`${pair.departmentName}-${pair.roleName}-${pair.id}`}
                      variant="info"
                    >
                      {pair.roleName} · {pair.departmentName}
                    </Badge>
                  ))
                )}
              </div>
            </div>
          </Panel>
        </div>
      </div>
    </section>
  )
}

function Panel({
  title,
  meta,
  action,
  children,
}: {
  title: string
  meta?: string
  action?: ReactNode
  children: ReactNode
}) {
  return (
    <section className="overflow-hidden rounded-xl border border-border bg-card shadow-sm">
      <div className="flex min-h-13 items-center justify-between gap-3 border-b border-border px-5 py-2.5">
        <div className="flex items-baseline gap-2">
          <h2 className="text-[0.95rem] font-semibold text-foreground">{title}</h2>
          {meta && <span className="text-xs text-muted-foreground">{meta}</span>}
        </div>
        {action}
      </div>
      {children}
    </section>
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

// Counts up from 0 once, writing straight to the DOM
function CountUp({ value }: { value: number }) {
  const ref = useRef<HTMLSpanElement>(null)
  useEffect(() => {
    const node = ref.current
    if (!node) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || value === 0) {
      node.textContent = String(value)
      return
    }
    const start = performance.now()
    const duration = 800
    let frame = 0
    const tick = (time: number) => {
      const progress = Math.min(1, (time - start) / duration)
      node.textContent = String(Math.round((1 - Math.pow(1 - progress, 3)) * value))
      if (progress < 1) frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [value])
  return <span ref={ref}>0</span>
}

function UpcomingTask({ task }: { task: TaskListItem }) {
  const { t, i18n } = useTranslation()
  const days = daysUntil(task.endTime)
  const date = parseApiDate(task.endTime)
  const status = statusFromName(task.statusName)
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
            {status ? t(`tasks.status.${status}`) : task.statusName}
            <span aria-hidden="true">·</span>
            {task.typeName}
          </span>
        </span>
        <Badge variant={due.tone} dot={false}>
          {due.label}
        </Badge>
      </Link>
    </li>
  )
}

function ListSkeleton({ rows = 4 }: { rows?: number }) {
  return (
    <ul className="divide-y divide-border" aria-busy="true">
      {Array.from({ length: rows }, (_, index) => (
        <li key={index} className="flex items-center gap-3.5 px-5 py-3.5">
          <span className="ws-skeleton h-10 w-11 rounded-lg" />
          <span className="flex-1 space-y-2">
            <span className="ws-skeleton h-3 w-2/3 rounded" />
            <span className="ws-skeleton h-2.5 w-1/3 rounded" />
          </span>
          <span className="ws-skeleton h-5 w-16 rounded-full" />
        </li>
      ))}
    </ul>
  )
}
