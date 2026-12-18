import { useMemo, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import {
  ArrowUpRight,
  BriefcaseBusiness,
  CalendarClock,
  CircleCheck,
  ListPlus,
  Megaphone,
  Upload,
  UserRound,
  UsersRound,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { ErrorState } from '@/components/common/ErrorState'
import { paths } from '@/app/router/paths'
import { cn } from '@/lib/utils'
import { useAccess } from '@/permissions/useAccess'
import type { Capability } from '@/permissions/access'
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

const STATUS_COLORS: Record<TaskStatusValue, string> = {
  Pending: 'bg-slate-400',
  InProgress: 'bg-primary',
  OnHold: 'bg-highlight',
  Completed: 'bg-success',
  Cancelled: 'bg-destructive/70',
}

const SHORTCUTS: Array<{
  labelKey: string
  to: string
  capability: Capability
  icon: typeof UsersRound
}> = [
  {
    labelKey: 'nav.clients',
    to: paths.clients,
    capability: 'contacts.view',
    icon: BriefcaseBusiness,
  },
  { labelKey: 'nav.users', to: paths.users, capability: 'users.view', icon: UsersRound },
  { labelKey: 'nav.account', to: paths.account, capability: 'account.view', icon: UserRound },
]

function startOfDay(date: Date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate())
}

// Whole days between today and the due date (negative = overdue)
function daysUntil(value: string) {
  const due = parseApiDate(value)
  if (!due) return undefined
  const diff = startOfDay(due).getTime() - startOfDay(new Date()).getTime()
  return Math.round(diff / 86_400_000)
}

export function DashboardPage() {
  const { t, i18n } = useTranslation()
  const access = useAccess()
  const user = useAuthStore((state) => state.user)
  const name = user?.fullName?.trim() || t('account.unknownUser')
  const canTasks = access.can('tasks.view')
  const canCampaigns = access.can('campaigns.view')

  const tasksQuery = useTasks(
    { pageNumber: 1, assignedToUserId: user?.id, groupBySubTask: false },
    canTasks && Boolean(user?.id),
  )
  const campaignsQuery = useCampaigns({ pageNumber: 1, status: 'InProgress' }, canCampaigns)
  const formatBudget = useBudgetFormatter()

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

  const now = new Date()
  const greeting = now.getHours() < 12 ? 'dashboard.goodMorning' : 'dashboard.goodEvening'
  const today = new Intl.DateTimeFormat(i18n.language, {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  }).format(now)

  const activeCampaigns = (campaignsQuery.data?.items ?? []).slice(0, 5)

  return (
    <section className="space-y-6">
      {/* Hero */}
      <div className="relative overflow-hidden rounded-2xl bg-sidebar p-6 text-sidebar-foreground shadow-float sm:p-8">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -end-24 -top-24 size-72 rounded-full bg-sidebar-primary/20 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-[0.07] [background-image:linear-gradient(to_right,white_1px,transparent_1px),linear-gradient(to_bottom,white_1px,transparent_1px)] [background-size:32px_32px] [mask-image:linear-gradient(to_bottom,black,transparent)]"
        />
        <div className="relative flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-xl">
            <p className="text-xs font-semibold text-sidebar-primary">{today}</p>
            <h1 className="mt-2 text-3xl font-extrabold tracking-tight sm:text-4xl" dir="auto">
              {t(greeting, { name })}
            </h1>
            <p className="mt-3 text-sm leading-7 text-sidebar-foreground/70">
              {t('dashboard.heroLine')}
            </p>
          </div>

          {canTasks && (
            <dl className="grid grid-cols-3 gap-2 sm:gap-3">
              <HeroStat
                label={t('dashboard.openTasks')}
                value={tasksQuery.isLoading ? undefined : openTasks.length}
              />
              <HeroStat
                label={t('dashboard.overdueTasks')}
                value={tasksQuery.isLoading ? undefined : overdue}
                tone={overdue > 0 ? 'alert' : undefined}
              />
              <HeroStat
                label={t('dashboard.dueThisWeek')}
                value={tasksQuery.isLoading ? undefined : thisWeek}
              />
            </dl>
          )}
        </div>

        <div className="relative mt-6 flex flex-wrap gap-2">
          {access.can('tasks.create') && (
            <Button
              asChild
              size="sm"
              className="bg-sidebar-primary text-[#06201d] hover:bg-sidebar-primary/90"
            >
              <Link to={paths.taskNew}>
                <ListPlus aria-hidden="true" />
                {t('shell.newTask')}
              </Link>
            </Button>
          )}
          {access.can('contacts.import') && (
            <Button
              asChild
              size="sm"
              variant="ghost"
              className="bg-white/5 text-sidebar-foreground hover:bg-white/10 hover:text-white"
            >
              <Link to={paths.clientsImport}>
                <Upload aria-hidden="true" />
                {t('shell.importContacts')}
              </Link>
            </Button>
          )}
          {access.can('campaigns.create') && (
            <Button
              asChild
              size="sm"
              variant="ghost"
              className="bg-white/5 text-sidebar-foreground hover:bg-white/10 hover:text-white"
            >
              <Link to={paths.campaignsNew}>
                <Megaphone aria-hidden="true" />
                {t('shell.newCampaign')}
              </Link>
            </Button>
          )}
        </div>
      </div>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        {canTasks && (
          <Panel
            title={t('dashboard.myTasks')}
            hint={t('dashboard.myTasksHint')}
            to={paths.tasks}
            isFetching={tasksQuery.isFetching && !tasksQuery.isLoading}
          >
            {tasksQuery.isLoading ? (
              <ListSkeleton />
            ) : tasksQuery.isError ? (
              <ErrorState
                error={tasksQuery.error}
                onRetry={() => void tasksQuery.refetch()}
                isRetrying={tasksQuery.isFetching}
              />
            ) : (
              <>
                {tasks.length > 0 && (
                  <div className="space-y-2 border-b border-border px-5 py-4">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-foreground">
                        {t('dashboard.statusMix')}
                      </span>
                      <span className="text-muted-foreground">
                        {t('dashboard.statusMixHint', { count: tasks.length })}
                      </span>
                    </div>
                    <div className="flex h-2 overflow-hidden rounded-full bg-muted">
                      {[...statusCounts.entries()].map(([status, count]) => (
                        <span
                          key={status}
                          className={cn('h-full', STATUS_COLORS[status])}
                          style={{ width: `${(count / tasks.length) * 100}%` }}
                          title={`${t(`tasks.status.${status}`)}: ${count}`}
                        />
                      ))}
                    </div>
                    <ul className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
                      {[...statusCounts.entries()].map(([status, count]) => (
                        <li key={status} className="flex items-center gap-1.5">
                          <span className={cn('size-2 rounded-full', STATUS_COLORS[status])} />
                          {t(`tasks.status.${status}`)}
                          <span className="font-semibold tabular-nums text-foreground">
                            {count}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
                {openTasks.length === 0 ? (
                  <div className="flex flex-col items-center gap-2 px-6 py-12 text-center">
                    <CircleCheck aria-hidden="true" className="size-8 text-success" />
                    <p className="text-sm font-semibold">{t('dashboard.noOpenTasks')}</p>
                  </div>
                ) : (
                  <ul className="divide-y divide-border">
                    {openTasks.slice(0, 6).map((task) => (
                      <TaskRow key={task.id} task={task} />
                    ))}
                  </ul>
                )}
              </>
            )}
          </Panel>
        )}

        <div className="space-y-6">
          {canCampaigns && (
            <Panel
              title={t('dashboard.activeCampaigns')}
              to={paths.campaigns}
              isFetching={campaignsQuery.isFetching && !campaignsQuery.isLoading}
            >
              {campaignsQuery.isLoading ? (
                <ListSkeleton rows={3} />
              ) : campaignsQuery.isError ? (
                <ErrorState
                  error={campaignsQuery.error}
                  onRetry={() => void campaignsQuery.refetch()}
                  isRetrying={campaignsQuery.isFetching}
                />
              ) : activeCampaigns.length === 0 ? (
                <p className="px-5 py-10 text-center text-sm text-muted-foreground">
                  {t('dashboard.noActiveCampaigns')}
                </p>
              ) : (
                <ul className="divide-y divide-border">
                  {activeCampaigns.map((campaign) => (
                    <li key={campaign.id}>
                      <Link
                        to={paths.campaign(campaign.id)}
                        className="flex items-center gap-3 px-5 py-3 transition-colors hover:bg-muted/50"
                      >
                        <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-highlight/15 text-highlight">
                          <Megaphone aria-hidden="true" className="size-4" />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-sm font-semibold" dir="auto">
                            {campaign.title || t('campaigns.untitled')}
                          </span>
                          <span className="block truncate text-xs text-muted-foreground" dir="auto">
                            {campaign.trackName || '—'}
                          </span>
                        </span>
                        <span className="text-sm font-semibold tabular-nums">
                          {formatBudget(campaign.budget)}
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </Panel>
          )}

          <div className="grid gap-3 sm:grid-cols-3 xl:grid-cols-1">
            {SHORTCUTS.filter((shortcut) => access.can(shortcut.capability)).map((shortcut) => {
              const Icon = shortcut.icon
              return (
                <Link
                  key={shortcut.to}
                  to={shortcut.to}
                  className="group flex items-center gap-3 rounded-xl border border-border bg-card p-3.5 shadow-card transition-colors hover:border-primary/40"
                >
                  <span className="grid size-9 place-items-center rounded-lg bg-accent text-accent-foreground">
                    <Icon aria-hidden="true" className="size-4" />
                  </span>
                  <span className="flex-1 text-sm font-semibold">{t(shortcut.labelKey)}</span>
                  <ArrowUpRight
                    aria-hidden="true"
                    className="size-4 text-muted-foreground transition-colors group-hover:text-primary rtl:-scale-x-100"
                  />
                </Link>
              )
            })}
          </div>
        </div>
      </div>
    </section>
  )
}

function HeroStat({
  label,
  value,
  tone,
}: {
  label: string
  value: number | undefined
  tone?: 'alert'
}) {
  return (
    <div className="min-w-24 rounded-xl border border-white/10 bg-white/[0.04] px-4 py-3">
      <dt className="text-[11px] font-medium text-sidebar-foreground/60">{label}</dt>
      <dd
        className={cn(
          'mt-1 text-2xl font-extrabold tabular-nums',
          tone === 'alert' ? 'text-highlight' : 'text-white',
        )}
      >
        {value === undefined ? <Skeleton className="h-7 w-8 bg-white/10" /> : value}
      </dd>
    </div>
  )
}

function Panel({
  title,
  hint,
  to,
  isFetching,
  children,
}: {
  title: string
  hint?: string
  to: string
  isFetching?: boolean
  children: ReactNode
}) {
  const { t } = useTranslation()
  return (
    <section className="relative overflow-hidden rounded-xl border border-border bg-card shadow-card">
      {isFetching && (
        <div aria-hidden="true" className="absolute inset-x-0 top-0 h-0.5 overflow-hidden">
          <div className="grid-progress h-full w-1/3 bg-primary" />
        </div>
      )}
      <header className="flex items-center justify-between gap-3 border-b border-border px-5 py-4">
        <div>
          <h2 className="text-base font-bold">{title}</h2>
          {hint && <p className="mt-0.5 text-xs text-muted-foreground">{hint}</p>}
        </div>
        <Button asChild variant="ghost" size="sm" className="text-primary">
          <Link to={to}>{t('dashboard.viewAll')}</Link>
        </Button>
      </header>
      {children}
    </section>
  )
}

function TaskRow({ task }: { task: TaskListItem }) {
  const { t, i18n } = useTranslation()
  const days = daysUntil(task.endTime)
  const due = parseApiDate(task.endTime)
  const status = statusFromName(task.statusName)

  const dueLabel =
    days === undefined
      ? '—'
      : days < 0
        ? t('dashboard.overdue')
        : days === 0
          ? t('dashboard.dueToday')
          : days === 1
            ? t('dashboard.dueTomorrow')
            : t('dashboard.dueIn', { count: days })
  const dueTone =
    days === undefined
      ? 'text-muted-foreground bg-muted'
      : days < 0
        ? 'text-destructive bg-destructive/10'
        : days <= 1
          ? 'text-warning bg-highlight/15'
          : 'text-muted-foreground bg-muted'

  return (
    <li>
      <Link
        to={paths.task(task.id)}
        className="flex items-center gap-3 px-5 py-3 transition-colors hover:bg-muted/50"
      >
        <span
          aria-hidden="true"
          className={cn(
            'h-9 w-1 shrink-0 rounded-full',
            status ? STATUS_COLORS[status] : 'bg-muted',
          )}
        />
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-semibold" dir="auto">
            {task.title}
          </span>
          <span className="mt-0.5 flex items-center gap-2 text-xs text-muted-foreground">
            <span dir="auto">{task.typeName}</span>
            <span aria-hidden="true">·</span>
            <span dir="auto">{task.statusName}</span>
          </span>
        </span>
        <span className="flex flex-col items-end gap-1">
          <span className={cn('rounded-md px-2 py-0.5 text-[11px] font-bold', dueTone)}>
            {dueLabel}
          </span>
          {due && (
            <span className="flex items-center gap-1 text-[11px] tabular-nums text-muted-foreground">
              <CalendarClock aria-hidden="true" className="size-3" />
              {new Intl.DateTimeFormat(i18n.language, { day: 'numeric', month: 'short' }).format(
                due,
              )}
            </span>
          )}
        </span>
      </Link>
    </li>
  )
}

function ListSkeleton({ rows = 5 }: { rows?: number }) {
  return (
    <div className="space-y-3 p-5" role="status" aria-busy="true">
      {Array.from({ length: rows }, (_, index) => (
        <div key={index} className="flex items-center gap-3">
          <Skeleton className="size-9 rounded-lg" />
          <div className="flex-1 space-y-1.5">
            <Skeleton className="h-3.5 w-2/3" />
            <Skeleton className="h-3 w-1/3" />
          </div>
        </div>
      ))}
    </div>
  )
}
