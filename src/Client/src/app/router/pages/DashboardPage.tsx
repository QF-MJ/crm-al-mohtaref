import { useEffect, useMemo, useRef, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import {
  AlarmClock,
  ArrowUpRight,
  CalendarRange,
  ListChecks,
  ListPlus,
  Megaphone,
  ShieldCheck,
  Upload,
  type LucideIcon,
} from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { buttonVariants } from '@/components/ui/button'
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
  const thisWeek = openTasks.filter((task) => {
    const days = daysUntil(task.endTime)
    return days !== undefined && days >= 0 && days <= 7
  }).length

  const statusCounts = useMemo(() => {
    const counts = new Map<TaskStatusValue, number>()
    for (const task of tasks) {
      const status = statusFromName(task.statusName)
      if (status) counts.set(status, (counts.get(status) ?? 0) + 1)
    }
    return counts
  }, [tasks])

  const campaigns = (campaignsQuery.data?.items ?? []).slice(0, 5)
  const now = new Date()
  const greeting = now.getHours() < 12 ? 'dashboard.goodMorning' : 'dashboard.goodEvening'
  const today = new Intl.DateTimeFormat(i18n.language, {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  }).format(now)
  const loadingTasks = tasksQuery.isLoading

  return (
    <section className="ws-stagger space-y-6">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm font-medium text-primary">{today}</p>
          <h1 className="mt-1 text-2xl font-bold text-foreground sm:text-[1.75rem]" dir="auto">
            {t(greeting, { name })}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">{t('dashboard.todayLine')}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {access.can('tasks.create') && (
            <Link to={paths.taskNew} viewTransition className={buttonVariants()}>
              <ListPlus aria-hidden="true" />
              {t('shell.newTask')}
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
        </div>
      </header>

      {(canTasks || canCampaigns) && (
        <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {canTasks && (
            <>
              <StatCard
                icon={ListChecks}
                label={t('dashboard.openTasks')}
                value={loadingTasks ? undefined : openTasks.length}
                to={paths.tasks}
              />
              <StatCard
                icon={AlarmClock}
                label={t('dashboard.overdueTasks')}
                value={loadingTasks ? undefined : overdue}
                tone={overdue > 0 ? 'alert' : undefined}
                to={paths.tasks}
              />
              <StatCard
                icon={CalendarRange}
                label={t('dashboard.dueThisWeek')}
                value={loadingTasks ? undefined : thisWeek}
                to={paths.tasks}
              />
            </>
          )}
          {canCampaigns && (
            <StatCard
              icon={Megaphone}
              label={t('dashboard.activeCampaigns')}
              value={
                campaignsQuery.isLoading ? undefined : (campaignsQuery.data?.items.length ?? 0)
              }
              to={paths.campaigns}
            />
          )}
        </dl>
      )}

      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        {canTasks && (
          <Panel
            title={t('dashboard.upcomingTasks')}
            action={
              <Link
                to={paths.tasks}
                viewTransition
                className="ws-arrow-link inline-flex items-center gap-1 text-sm font-medium text-primary"
              >
                {t('dashboard.viewAll')}
                <ArrowUpRight aria-hidden="true" className="size-4 rtl:-scale-x-100" />
              </Link>
            }
          >
            {loadingTasks ? (
              <ListSkeleton />
            ) : openTasks.length === 0 ? (
              <p className="px-5 py-10 text-center text-sm text-muted-foreground">
                {t('dashboard.noUpcoming')}
              </p>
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
              <div className="space-y-4 p-5">
                <div className="flex h-2.5 gap-0.5 overflow-hidden rounded-full bg-muted">
                  {tasks.length > 0 &&
                    STATUS_ORDER.map((status) => {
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
                <ul className="grid grid-cols-2 gap-x-4 gap-y-2">
                  {STATUS_ORDER.map((status) => (
                    <li key={status} className="flex items-center gap-2 text-sm">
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
            </Panel>
          )}

          {canCampaigns && (
            <Panel title={t('dashboard.runningCampaigns')}>
              {campaignsQuery.isLoading ? (
                <ListSkeleton rows={3} />
              ) : campaigns.length === 0 ? (
                <p className="px-5 py-8 text-center text-sm text-muted-foreground">
                  {t('dashboard.noCampaigns')}
                </p>
              ) : (
                <ul className="divide-y divide-border">
                  {campaigns.map((campaign) => (
                    <li key={campaign.id}>
                      <Link
                        to={paths.campaign(campaign.id)}
                        viewTransition
                        className="ws-row-link flex items-center gap-3 px-5 py-3"
                      >
                        <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-brand-soft text-primary">
                          <Megaphone aria-hidden="true" className="size-4" />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-sm font-semibold text-foreground">
                            {campaign.title}
                          </span>
                          <span className="block truncate text-xs text-muted-foreground">
                            {campaign.trackName}
                          </span>
                        </span>
                        <span className="text-end">
                          <span className="block text-xs text-muted-foreground">
                            {t('dashboard.budget')}
                          </span>
                          <span className="block text-sm font-semibold tabular-nums">
                            {formatBudget(campaign.budget)}
                          </span>
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </Panel>
          )}

          <Panel title={t('dashboard.yourAccess')}>
            <div className="space-y-3 p-5">
              <div className="flex items-start gap-3">
                <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-brand-soft text-primary">
                  <ShieldCheck aria-hidden="true" className="size-4" />
                </span>
                <dl className="grid flex-1 gap-2 text-sm">
                  <div className="flex justify-between gap-3">
                    <dt className="text-muted-foreground">{t('dashboard.accessLevel')}</dt>
                    <dd className="font-semibold text-foreground">
                      {access.isAdmin
                        ? t('permissions.levelAdmin')
                        : access.isManager
                          ? t('permissions.levelManager')
                          : t('permissions.levelEmployee')}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-3">
                    <dt className="text-muted-foreground">{t('dashboard.scope')}</dt>
                    <dd className="text-end font-semibold text-foreground">
                      {access.isAdmin
                        ? t('dashboard.scopeAll')
                        : access.managerDepartments.length > 0
                          ? access.managerDepartments.join('، ')
                          : t('dashboard.scopeOwn')}
                    </dd>
                  </div>
                </dl>
              </div>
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
  action,
  children,
}: {
  title: string
  action?: ReactNode
  children: ReactNode
}) {
  return (
    <section className="overflow-hidden rounded-xl border border-border bg-card shadow-sm">
      <div className="flex items-center justify-between gap-3 border-b border-border px-5 py-3.5">
        <h2 className="text-[0.95rem] font-semibold text-foreground">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  )
}

function StatCard({
  icon: Icon,
  label,
  value,
  tone,
  to,
}: {
  icon: LucideIcon
  label: string
  value?: number
  tone?: 'alert'
  to: string
}) {
  return (
    <Link
      to={to}
      viewTransition
      className="ws-lift ws-spotlight group relative block overflow-hidden rounded-xl border border-border bg-card p-4 shadow-sm"
    >
      <div className="flex items-center justify-between gap-2">
        <dt className="text-sm text-muted-foreground">{label}</dt>
        <span
          className={cn(
            'grid size-9 place-items-center rounded-xl transition-transform duration-300 group-hover:scale-110',
            tone === 'alert' ? 'bg-rose-50 text-rose-600' : 'bg-brand-soft text-primary',
          )}
        >
          <Icon aria-hidden="true" className="size-4" />
        </span>
      </div>
      <dd
        className={cn(
          'mt-3 text-3xl font-bold tabular-nums',
          tone === 'alert' ? 'text-rose-600' : 'text-foreground',
        )}
      >
        {value === undefined ? (
          <span className="block h-9 w-12 animate-pulse rounded-lg bg-muted" />
        ) : (
          <CountUp value={value} />
        )}
      </dd>
    </Link>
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
    const duration = 700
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
  const { t } = useTranslation()
  const days = daysUntil(task.endTime)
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
        className="ws-row-link flex items-center gap-3 px-5 py-3.5"
      >
        <span
          aria-hidden="true"
          className={cn(
            'size-2.5 shrink-0 rounded-full ring-4 ring-muted',
            status ? STATUS_FILL[status] : 'bg-slate-400',
          )}
        />
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-semibold text-foreground">{task.title}</span>
          <span className="block truncate text-xs text-muted-foreground">
            {task.typeName}
            {status && ` · ${t(`tasks.status.${status}`)}`}
          </span>
        </span>
        <Badge variant={due.tone}>{due.label}</Badge>
      </Link>
    </li>
  )
}

function ListSkeleton({ rows = 4 }: { rows?: number }) {
  return (
    <ul className="divide-y divide-border">
      {Array.from({ length: rows }, (_, index) => (
        <li key={index} className="flex items-center gap-3 px-5 py-4">
          <span className="size-2.5 rounded-full bg-muted" />
          <span className="h-3.5 flex-1 animate-pulse rounded bg-muted" />
          <span className="h-5 w-16 animate-pulse rounded-full bg-muted" />
        </li>
      ))}
    </ul>
  )
}
