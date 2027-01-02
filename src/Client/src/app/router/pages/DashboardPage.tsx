import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { CalendarDays, Headset, ListPlus, Megaphone, ShieldCheck, Upload } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { buttonVariants } from '@/components/ui/button'
import { ErrorState } from '@/components/common/ErrorState'
import { paths } from '@/app/router/paths'
import { cn } from '@/lib/utils'
import { useAccess } from '@/permissions/useAccess'
import { useAuthStore } from '@/stores/auth.store'
import {
  ActiveCampaignsPanel,
  allowedSections,
  CampaignsPanel,
  CoursesPanel,
  CustomerServicePanel,
  MyTaskStats,
  Panel,
  SalesPanel,
  TaskDistributionPanel,
  TeamTasksPanel,
  UpcomingTasksPanel,
  useDashboard,
  type DashboardSection,
} from '@/features/dashboard'

export function DashboardPage() {
  const { t, i18n } = useTranslation()
  const access = useAccess()
  const user = useAuthStore((state) => state.user)
  const name = user?.fullName?.trim() || t('account.unknownUser')
  const sections = useMemo(() => allowedSections(access), [access])
  const { data, error, refetch, isFetching } = useDashboard(user?.id, sections)
  const failed = Boolean(error) && !data
  const shows = (section: DashboardSection) => !failed && sections.includes(section)
  // Courses sit in the shorter of the two overview columns
  const coursesFirst = shows('CoursesOverview') && !shows('CustomerServiceOverview')
  const firstColumn = coursesFirst || shows('SalesOverview') || shows('CustomerServiceOverview')
  const secondColumn = shows('CampaignsOverview') || (shows('CoursesOverview') && !coursesFirst)
  const courses = shows('CoursesOverview') && <CoursesPanel data={data?.coursesOverview} />
  const activeCampaigns = shows('ActiveCampaigns') && (
    <ActiveCampaignsPanel data={data?.activeCampaigns} />
  )

  const now = new Date()
  const greeting = now.getHours() < 12 ? 'dashboard.goodMorning' : 'dashboard.goodEvening'
  const today = new Intl.DateTimeFormat(i18n.language, {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  }).format(now)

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

      {failed && (
        <div className="rounded-xl border border-border bg-card">
          <ErrorState error={error} onRetry={() => void refetch()} isRetrying={isFetching} />
        </div>
      )}

      {shows('MyTaskSummary') && (
        <MyTaskStats summary={data?.myTaskSummary} week={data?.myWeekTasks} />
      )}

      <div
        className={cn(
          'grid items-start gap-4',
          sections.length > 0 && !failed && 'lg:grid-cols-[minmax(0,1.65fr)_minmax(0,1fr)]',
        )}
      >
        <div className="space-y-4 empty:hidden">
          {shows('MyUpcomingTasks') && <UpcomingTasksPanel tasks={data?.myUpcomingTasks} />}
          {shows('TeamTasksOverview') ? (
            <TeamTasksPanel data={data?.teamTasksOverview} />
          ) : (
            activeCampaigns
          )}
        </div>

        <div className="space-y-4">
          {shows('MyTaskDistribution') && (
            <TaskDistributionPanel
              data={data?.myTaskDistribution}
              openByType={data?.myTaskSummary?.openByType}
            />
          )}
          {shows('TeamTasksOverview') && activeCampaigns}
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

      {(firstColumn || secondColumn) && (
        <div
          className={cn('grid items-start gap-4', firstColumn && secondColumn && 'lg:grid-cols-2')}
        >
          <div className="space-y-4 empty:hidden">
            {shows('SalesOverview') && <SalesPanel data={data?.salesOverview} />}
            {shows('CustomerServiceOverview') && (
              <CustomerServicePanel data={data?.customerServiceOverview} />
            )}
            {coursesFirst && courses}
          </div>
          <div className="space-y-4 empty:hidden">
            {shows('CampaignsOverview') && <CampaignsPanel data={data?.campaignsOverview} />}
            {!coursesFirst && courses}
          </div>
        </div>
      )}
    </section>
  )
}
