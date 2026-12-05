import { useMemo, useState, type FormEvent, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { ListChecks, Plus, Search } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select, type SelectOption } from '@/components/ui/select'
import { PageHeader } from '@/components/common/PageHeader'
import { EmptyState } from '@/components/common/EmptyState'
import { ErrorState } from '@/components/common/ErrorState'
import { TableSkeleton } from '@/components/common/TableSkeleton'
import { Pagination } from '@/components/common/Pagination'
import { paths } from '@/app/router/paths'
import { useAccess } from '@/permissions/useAccess'
import { useAuthStore } from '@/stores/auth.store'
import { useManagedUsers } from '@/features/lookups'
import { cn } from '@/lib/utils'
import { useTasks } from '../api/tasks.queries'
import { FILTERABLE_TASK_TYPES } from '../taskEnums'
import { TaskStatusBadge } from '../components/TaskLabels'
import { TaskStatusSelect } from '../components/TaskStatusSelect'
import { TaskBoard } from '../components/TaskBoard'
import { useTaskTypeLabel } from '../hooks/useTaskTypeLabel'
import { dayEnd, dayStart, formatDateTime } from '../lib/dates'
import type { TaskFilters, TaskListItem, TaskTypeValue } from '../types'

type ViewMode = 'list' | 'grouped' | 'board'

/**
 * نطاق المهام المعروضة (حسب صلاحية GetTasksQueryHandler.IsOwnerAsync):
 * all = كل المهام (مدير الإدارة فقط)، created = المهام التي أنشأتُها،
 * mine = المسندة إليّ، أو معرّف موظف = المسندة إليه.
 */
type Scope = 'all' | 'created' | 'mine' | (string & {})

interface DraftFilters {
  title: string
  type: string
  from: string
  to: string
  scope: Scope
}

function defaultScope(isAdmin: boolean, isManager: boolean): Scope {
  if (isAdmin) return 'all'
  return isManager ? 'created' : 'mine'
}

function toFilters(draft: DraftFilters, userId: string): TaskFilters {
  const scope = draft.scope
  return {
    pageNumber: 1,
    title: draft.title.trim() || undefined,
    type: (draft.type || undefined) as TaskTypeValue | undefined,
    // الفترة اختيارية: الحقل الفارغ لا يُرسل
    startTime: draft.from ? dayStart(draft.from) : undefined,
    endTime: draft.to ? dayEnd(draft.to) : undefined,
    createdByUserId: scope === 'created' ? userId : undefined,
    assignedToUserId:
      scope === 'mine' ? userId : scope === 'all' || scope === 'created' ? undefined : scope,
    groupBySubTask: false,
  }
}

export function TasksPage() {
  const { t, i18n } = useTranslation()
  const access = useAccess()
  const userId = useAuthStore((state) => state.user?.id) ?? ''
  const typeLabel = useTaskTypeLabel()

  const emptyDraft = useMemo<DraftFilters>(
    () => ({
      title: '',
      type: '',
      from: '',
      to: '',
      scope: defaultScope(access.isAdmin, access.isManager),
    }),
    [access.isAdmin, access.isManager],
  )
  const [draft, setDraft] = useState<DraftFilters>(emptyDraft)
  const [filters, setFilters] = useState<TaskFilters>(() => toFilters(emptyDraft, userId))
  const [view, setView] = useState<ViewMode>('board')
  // طلب واحد فقط لكل عرض: اللوحة والقائمة من القائمة المسطحة، والعرض المجمّع من groupBySubTask
  const viewFilters = useMemo(
    () => ({ ...filters, groupBySubTask: view === 'grouped' }),
    [filters, view],
  )

  // المدير يتابع مهام موظفي أقسامه؛ الموظف يرى مهامه فقط فلا نطلب القائمة أصلاً
  const managedUsersQuery = useManagedUsers(userId, access.isManager)
  const scopeOptions: SelectOption[] = useMemo(() => {
    const others = (managedUsersQuery.data ?? []).filter(
      (user) => user.id.toLowerCase() !== userId.toLowerCase(),
    )
    return [
      ...(access.isAdmin ? [{ value: 'all', label: t('tasks.scopeAll') }] : []),
      { value: 'created', label: t('tasks.scopeCreated') },
      { value: 'mine', label: t('tasks.myTasks') },
      ...others.map((user) => ({ value: String(user.id), label: user.name })),
    ]
  }, [managedUsersQuery.data, userId, access.isAdmin, t])

  const tasksQuery = useTasks(viewFilters, Boolean(userId))

  const rangeInvalid = Boolean(draft.from && draft.to && draft.from > draft.to)

  const applyFilters = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (rangeInvalid) return
    setFilters(toFilters(draft, userId))
  }

  const clearFilters = () => {
    setDraft(emptyDraft)
    setFilters(toFilters(emptyDraft, userId))
  }

  const changeView = (next: ViewMode) => {
    setView(next)
    setFilters((current) => ({ ...current, pageNumber: 1 }))
  }

  const typeOptions: SelectOption[] = [
    { value: '', label: t('tasks.allTypes') },
    ...FILTERABLE_TASK_TYPES.map((type) => ({
      value: type.value,
      label: t(`tasks.type.${type.value}`),
    })),
  ]

  const hasFilters = Boolean(filters.title || filters.type || filters.startTime || filters.endTime)
  const tasks = view === 'grouped' ? [] : (tasksQuery.data?.tasks ?? [])
  const groups = view === 'grouped' ? Object.entries(tasksQuery.data?.groupTasks ?? {}) : []
  const isEmpty = view === 'grouped' ? groups.length === 0 : tasks.length === 0
  const hasNextPage = Boolean(tasksQuery.data?.page?.hasNextPage)
  // الباك يتحقق من الملكية لكل مهمة؛ الموظف غير المدير يُرفض دائماً (UpdateTaskCommand)
  const canChangeStatus = access.isManager
  const pageNumber = filters.pageNumber
  // عمود المنفذ يظهر عندما لا تكون كل المهام مسندة إليّ
  const viewingOther = filters.assignedToUserId !== userId

  const goToPage = (next: number) =>
    setFilters((current) => ({ ...current, pageNumber: Math.max(1, next) }))

  return (
    <section className="space-y-5">
      <PageHeader
        breadcrumb={t('tasks.breadcrumb')}
        title={t('tasks.title')}
        description={access.isManager ? t('tasks.subtitleManager') : t('tasks.subtitle')}
        actions={
          access.isManager ? (
            <Link
              to={paths.taskNew}
              className="inline-flex h-9 items-center gap-2 rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground hover:bg-primary/90"
            >
              <Plus aria-hidden="true" className="size-4" />
              {t('tasks.create')}
            </Link>
          ) : null
        }
      />

      <form
        onSubmit={applyFilters}
        aria-label={t('tasks.filters')}
        className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5"
      >
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          <FilterField label={t('tasks.taskTitle')}>
            <Input
              value={draft.title}
              maxLength={200}
              placeholder={t('tasks.titlePlaceholder')}
              onChange={(event) =>
                setDraft((current) => ({ ...current, title: event.target.value }))
              }
            />
          </FilterField>
          <FilterField label={t('tasks.typeLabel')}>
            <Select
              value={draft.type}
              onValueChange={(type) => setDraft((current) => ({ ...current, type }))}
              options={typeOptions}
            />
          </FilterField>
          {access.isManager && (
            <FilterField label={t('tasks.assignee')}>
              <Select
                value={draft.scope}
                onValueChange={(scope) => setDraft((current) => ({ ...current, scope }))}
                options={scopeOptions}
                disabled={managedUsersQuery.isLoading}
              />
            </FilterField>
          )}
          <FilterField label={t('tasks.from')}>
            <Input
              type="date"
              value={draft.from}
              max={draft.to || undefined}
              onChange={(event) =>
                setDraft((current) => ({ ...current, from: event.target.value }))
              }
            />
          </FilterField>
          <FilterField label={t('tasks.to')}>
            <Input
              type="date"
              value={draft.to}
              min={draft.from || undefined}
              onChange={(event) => setDraft((current) => ({ ...current, to: event.target.value }))}
            />
          </FilterField>
        </div>

        <p className="mt-3 text-xs leading-6 text-slate-500">{t('tasks.rangeHint')}</p>
        {rangeInvalid && (
          <p role="alert" className="mt-1 text-sm text-destructive">
            {t('tasks.rangeInvalid')}
          </p>
        )}
        {managedUsersQuery.isError && (
          <p role="alert" className="mt-1 text-sm text-destructive">
            {t('tasks.assigneesError')}
          </p>
        )}

        <div className="mt-4 flex flex-wrap justify-center gap-2">
          <Button type="submit" size="sm" disabled={rangeInvalid}>
            <Search aria-hidden="true" />
            {t('actions.search')}
          </Button>
          <Button type="button" variant="outline" size="sm" onClick={clearFilters}>
            {t('tasks.clearFilters')}
          </Button>
        </div>
      </form>

      <section className="rounded-2xl border border-slate-200 bg-white shadow-sm">
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-4 py-4 sm:px-5">
          <div>
            <h2 className="font-semibold text-slate-900">{t(`tasks.${view}Title`)}</h2>
            <p className="mt-1 text-xs leading-6 text-slate-500">{t(`tasks.${view}Description`)}</p>
          </div>
          <div
            role="group"
            aria-label={t('tasks.viewMode')}
            className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5"
          >
            <ViewToggle active={view === 'board'} onClick={() => changeView('board')}>
              {t('tasks.viewBoard')}
            </ViewToggle>
            <ViewToggle active={view === 'list'} onClick={() => changeView('list')}>
              {t('tasks.viewList')}
            </ViewToggle>
            <ViewToggle active={view === 'grouped'} onClick={() => changeView('grouped')}>
              {t('tasks.viewGrouped')}
            </ViewToggle>
          </div>
        </header>

        {tasksQuery.isLoading ? (
          <TableSkeleton rows={6} columns={5} />
        ) : tasksQuery.isError ? (
          <ErrorState
            error={tasksQuery.error}
            onRetry={() => void tasksQuery.refetch()}
            isRetrying={tasksQuery.isFetching}
          />
        ) : isEmpty ? (
          <EmptyState
            icon={ListChecks}
            title={hasFilters ? t('tasks.emptyFiltered') : t('tasks.empty')}
            description={hasFilters ? t('tasks.emptyFilteredHint') : t('tasks.emptyHint')}
            action={
              pageNumber > 1 ? (
                <Button type="button" size="sm" onClick={() => goToPage(pageNumber - 1)}>
                  {t('pagination.previous')}
                </Button>
              ) : null
            }
          />
        ) : (
          <>
            {view === 'board' || view === 'grouped' ? (
              <TaskBoard
                tasks={tasks}
                groups={groups}
                canChangeStatus={canChangeStatus}
                showAssignee={viewingOther}
              />
            ) : (
              <div className="overflow-x-auto lg:overflow-visible">
                <table className="w-full min-w-[760px] text-start text-sm">
                  <thead className="bg-slate-50 text-xs font-medium text-slate-500">
                    <tr>
                      <th scope="col" className="px-4 py-3 text-start">
                        {t('tasks.taskTitle')}
                      </th>
                      <th scope="col" className="px-4 py-3 text-start">
                        {t('tasks.typeLabel')}
                      </th>
                      <th scope="col" className="px-4 py-3 text-start">
                        {t('tasks.statusLabel')}
                      </th>
                      <th scope="col" className="px-4 py-3 text-start">
                        {t('tasks.endTime')}
                      </th>
                      {viewingOther && (
                        <th scope="col" className="px-4 py-3 text-start">
                          {t('tasks.assignee')}
                        </th>
                      )}
                      <th scope="col" className="px-4 py-3 text-start">
                        {t('tasks.actions')}
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {tasks.map((task) => (
                      <TaskRow
                        key={task.id}
                        task={task}
                        typeLabel={typeLabel(task.typeName)}
                        endTime={formatDateTime(task.endTime, i18n.language)}
                        showAssignee={viewingOther}
                        canChangeStatus={canChangeStatus}
                      />
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            <Pagination
              pageNumber={pageNumber}
              hasNextPage={hasNextPage}
              isFetching={tasksQuery.isFetching}
              onPrevious={() => goToPage(pageNumber - 1)}
              onNext={() => goToPage(pageNumber + 1)}
            />
          </>
        )}
      </section>
    </section>
  )
}

function TaskRow({
  task,
  typeLabel,
  endTime,
  showAssignee,
  canChangeStatus,
}: {
  task: TaskListItem
  typeLabel: string
  endTime: string
  showAssignee: boolean
  canChangeStatus: boolean
}) {
  const { t } = useTranslation()
  return (
    <tr className="transition-colors hover:bg-teal-50/50">
      <td className="max-w-[320px] px-4 py-3 font-medium text-slate-800">
        <Link
          to={paths.task(task.id)}
          className="block truncate hover:text-primary hover:underline"
          dir="auto"
          title={task.title}
        >
          {task.title?.trim() || t('tasks.untitled')}
        </Link>
      </td>
      <td className="px-4 py-3 text-slate-600">{typeLabel}</td>
      <td className="px-4 py-3">
        {canChangeStatus ? (
          <TaskStatusSelect taskId={task.id} taskTitle={task.title} statusName={task.statusName} />
        ) : (
          <TaskStatusBadge statusName={task.statusName} />
        )}
      </td>
      <td className="px-4 py-3 text-slate-600">{endTime}</td>
      {showAssignee && (
        <td className="px-4 py-3 text-slate-600" dir="auto">
          {task.assignedToUserFullName || '—'}
        </td>
      )}
      <td className="px-4 py-3">
        <Link
          to={paths.task(task.id)}
          className="inline-flex h-8 items-center rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 hover:bg-slate-50"
        >
          {t('actions.view')}
        </Link>
      </td>
    </tr>
  )
}

function ViewToggle({
  active,
  onClick,
  children,
}: {
  active: boolean
  onClick: () => void
  children: ReactNode
}) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={cn(
        'h-8 rounded-md px-3 text-xs font-medium transition-colors',
        active ? 'bg-white text-teal-800 shadow-sm' : 'text-slate-500 hover:text-slate-700',
      )}
    >
      {children}
    </button>
  )
}

function FilterField({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="space-y-1.5 text-xs font-medium text-slate-500">
      <span>{label}</span>
      {children}
    </label>
  )
}
