import { useMemo, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { CalendarRange, KanbanSquare, ListChecks, Plus, Rows3 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select, type SelectOption } from '@/components/ui/select'
import { Checkbox } from '@/components/ui/checkbox'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { DebouncedSearch, FilterChips, type ActiveFilter } from '@/components/data-table/parts'
import { PageHeader } from '@/components/common/PageHeader'
import { EmptyState } from '@/components/common/EmptyState'
import { ErrorState } from '@/components/common/ErrorState'
import { TableSkeleton } from '@/components/common/TableSkeleton'
import { Pagination } from '@/components/common/Pagination'
import { paths } from '@/app/router/paths'
import { usePersistedSearchParams, toSearchParams } from '@/hooks/usePersistedSearchParams'
import { useAccess } from '@/permissions/useAccess'
import type { Access } from '@/permissions/access'
import { useAuthStore } from '@/stores/auth.store'
import { useLookups, useManagedUsers, type LookupItem } from '@/features/lookups'
import { cn } from '@/lib/utils'
import { useTasks } from '../api/tasks.queries'
import { TaskBoard } from '../components/TaskBoard'
import { viewableTaskTypes } from '../lib/taskTypes'
import { dayEnd, dayStart } from '../lib/dates'
import type { TaskFilters, TaskTypeValue } from '../types'

type ViewMode = 'board' | 'grouped'

/** المنفذ: '' = الكل (ضمن القسم المختار)، mine = أنا، أو معرّف موظف من موظفي أقسامي */
interface DraftFilters {
  title: string
  type: string
  from: string
  to: string
  assignee: string
  /** فلتر مستقل عن المنفذ: المهام التي أنشأتُها */
  createdByMe: boolean
  departmentId: string
}

/** نفس منطق صفحة الموظفين: مدير الإدارة يرى كل الأقسام، ومدير القسم يرى أقسامه فقط */
function departmentsFor(access: Access, departments: LookupItem[] | undefined | null) {
  const all = departments ?? []
  return access.isAdmin
    ? all
    : all.filter((department) => access.managerDepartments.includes(department.name.trim()))
}

const sameId = (a: string, b: string) => a.toLowerCase() === b.toLowerCase()

/** رقم الصفحة من الرابط (?page=3)؛ أي قيمة غير صالحة = الصفحة الأولى */
function pageFromParams(params: URLSearchParams) {
  const page = Number(params.get('page'))
  return Number.isInteger(page) && page > 1 ? page : 1
}

function draftFromParams(params: URLSearchParams, access: Access): DraftFilters {
  const allowedTypes: string[] = viewableTaskTypes(access)
  const type = params.get('type') ?? ''
  return {
    title: params.get('title') ?? '',
    type: allowedTypes.includes(type) ? type : '',
    from: params.get('from') ?? '',
    to: params.get('to') ?? '',
    assignee: access.isManager ? (params.get('assignee') ?? '') : 'mine',
    createdByMe: access.isManager && params.get('created') === '1',
    departmentId: access.isManager ? (params.get('department') ?? '') : '',
  }
}

export function TasksPage() {
  const { t } = useTranslation()
  const access = useAccess()
  const userId = useAuthStore((state) => state.user?.id) ?? ''
  // مفتاح لكل مستخدم: من يسجّل الدخول بعد غيره في نفس التبويب لا يرث فلاتره
  const [params, setParams] = usePersistedSearchParams(`tasks:${userId}`)

  const view: ViewMode = params.get('view') === 'grouped' ? 'grouped' : 'board'
  const pageNumber = pageFromParams(params)
  const applied = useMemo(() => draftFromParams(params, access), [params, access])

  // المسودة تتبع الرابط: عند الرجوع للصفحة أو مسح الفلاتر تُعبّأ الحقول من الرابط من جديد
  const paramsKey = params.toString()
  const [draft, setDraft] = useState<DraftFilters>(applied)
  const [syncedKey, setSyncedKey] = useState(paramsKey)
  if (syncedKey !== paramsKey) {
    setSyncedKey(paramsKey)
    setDraft(applied)
  }

  // الموظف يرى مهامه فقط، فلا نطلب قائمة الموظفين ولا الأقسام أصلاً
  const managedUsersQuery = useManagedUsers(userId, access.isManager)
  // الافتراضي في useLookups = الأقسام فقط
  const lookupsQuery = useLookups(undefined, access.isManager)
  const departmentOptions = useMemo(
    () => departmentsFor(access, lookupsQuery.data?.departments),
    [access, lookupsQuery.data?.departments],
  )
  // مدير القسم يجب أن يرسل قسماً (أو منفذاً/منشئاً) وإلا يرفض الباك الطلب بـ 403
  const defaultDepartmentId =
    !access.isAdmin && departmentOptions[0] ? String(departmentOptions[0].id) : ''

  // قيم الرابط قد تأتي من رابط مشارك: نتجاهل قسماً أو موظفاً لا يحق للمستخدم الفلترة به
  // (وإلا يرفض الباك الطلب بـ 403) ونرجع للقيمة الافتراضية
  const resolveDepartment = (id: string) =>
    access.isAdmin || departmentOptions.some((department) => String(department.id) === id)
      ? id
      : defaultDepartmentId
  const resolveAssignee = (value: string) =>
    value === '' ||
    value === 'mine' ||
    managedUsersQuery.data?.some((user) => sameId(String(user.id), value))
      ? value
      : ''
  const appliedDepartmentId = access.isManager ? resolveDepartment(applied.departmentId) : ''
  const appliedAssignee = access.isManager ? resolveAssignee(applied.assignee) : 'mine'

  const filters = useMemo<TaskFilters>(
    () => ({
      pageNumber,
      title: applied.title.trim() || undefined,
      type: (applied.type || undefined) as TaskTypeValue | undefined,
      // الفترة اختيارية: الحقل الفارغ لا يُرسل
      startTime: applied.from ? dayStart(applied.from) : undefined,
      endTime: applied.to ? dayEnd(applied.to) : undefined,
      assignedToUserId: appliedAssignee === 'mine' ? userId : appliedAssignee || undefined,
      createdByUserId: applied.createdByMe ? userId : undefined,
      departmentId: appliedDepartmentId || undefined,
      // طلب واحد فقط لكل عرض: اللوحة من القائمة المسطحة، والعرض المجمّع من groupBySubTask
      groupBySubTask: view === 'grouped',
    }),
    [applied, appliedAssignee, appliedDepartmentId, userId, view, pageNumber],
  )

  // ننتظر القوائم اللازمة للتحقق من الفلاتر حتى لا نرسل طلباً سيُرفض أو يُعاد:
  // مدير القسم يحتاج قسمه، والموظف المختار من الرابط يجب أن يكون من موظفي أقسامي
  const pickedUser = applied.assignee !== '' && applied.assignee !== 'mine'
  const waitingForLookups =
    access.isManager &&
    ((!access.isAdmin && lookupsQuery.isLoading) || (pickedUser && managedUsersQuery.isLoading))
  const tasksQuery = useTasks(filters, Boolean(userId) && !waitingForLookups)

  const assigneeOptions: SelectOption[] = useMemo(() => {
    const others = (managedUsersQuery.data ?? []).filter(
      (user) => user.id.toLowerCase() !== userId.toLowerCase(),
    )
    return [
      { value: '', label: t('tasks.assigneeAny') },
      { value: 'mine', label: t('tasks.myTasks') },
      ...others.map((user) => ({ value: String(user.id), label: user.name })),
    ]
  }, [managedUsersQuery.data, userId, t])

  const departmentFilterOptions: SelectOption[] = [
    ...(access.isAdmin ? [{ value: '', label: t('tasks.allDepartments') }] : []),
    ...departmentOptions.map((department) => ({
      value: String(department.id),
      label: department.name,
    })),
  ]

  // الأنواع حسب أقسام المستخدم (نفس قاعدة الباك في GetTasksQueryHandler)
  const typeOptions: SelectOption[] = [
    { value: '', label: t('tasks.allTypes') },
    ...viewableTaskTypes(access).map((type) => ({
      value: type,
      label: t(`tasks.type.${type}`),
    })),
  ]

  const rangeInvalid = Boolean(draft.from && draft.to && draft.from > draft.to)

  // أي تغيير في الفلاتر أو التبويب يرجع للصفحة الأولى (لا نرسل page)
  const save = (next: DraftFilters, nextView: ViewMode, page = 1) =>
    setParams(
      toSearchParams({
        title: next.title.trim(),
        type: next.type,
        from: next.from,
        to: next.to,
        assignee: access.isManager ? next.assignee : undefined,
        created: next.createdByMe,
        department: next.departmentId,
        view: nextView === 'grouped' ? 'grouped' : undefined,
        page: page > 1 ? page : undefined,
      }),
    )

  const applyFilters = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (rangeInvalid) return
    save(draft, view)
  }

  // التصفير الوحيد للفلاتر والتبويب
  const clearFilters = () => setParams(new URLSearchParams())

  const changeView = (next: ViewMode) => save(applied, next)

  // التنقل بين الصفحات بضغطة صريحة فقط (لا تحميل تلقائي عند التمرير)،
  // ثم نرجع لأعلى القائمة حتى يبدأ المستخدم من أول الصفحة الجديدة
  const resultsRef = useRef<HTMLElement>(null)
  const goToPage = (page: number) => {
    save(applied, view, Math.max(1, page))
    resultsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  const hasFilters = Boolean(
    filters.title || filters.type || filters.startTime || filters.endTime || applied.createdByMe,
  )
  // صفحة واحدة فقط معروضة: العرض المجمّع قد يُظهر نفس المهمة الأم في صفحتين
  // (الباك يقسّم المهام الفرعية على الصفحات)، وكل صفحة تعرض مهامها الفرعية فقط
  const data = tasksQuery.data
  const tasks = useMemo(() => (view === 'grouped' ? [] : (data?.tasks ?? [])), [data, view])
  const groups = useMemo(
    () => (view === 'grouped' ? Object.entries(data?.groupTasks ?? {}) : []),
    [data, view],
  )
  const isEmpty = view === 'grouped' ? groups.length === 0 : tasks.length === 0
  // PATCH /tasks/{id}/status: القائمة لا تعرض إلا مهام المستخدم أو موظفي أقسامه،
  // وهو نفس نطاق الملكية في UpdateTaskStatusCommandHandler؛ فالموظف يغيّر حالة مهامه أيضاً.
  const canChangeStatus = access.can('tasks.changeStatus')
  // اسم المنفذ يظهر عندما لا تكون كل المهام مسندة إليّ
  const viewingOther = filters.assignedToUserId !== userId

  const update = <K extends keyof DraftFilters>(key: K, value: DraftFilters[K]) =>
    setDraft((current) => ({ ...current, [key]: value }))

  const patch = (next: Partial<DraftFilters>) => save({ ...applied, ...next }, view)

  const activeFilters: ActiveFilter[] = []
  const pushFilter = (id: string, label: string, value: string, reset: Partial<DraftFilters>) => {
    if (value) activeFilters.push({ id, label, value, onRemove: () => patch(reset) })
  }
  pushFilter('title', t('tasks.taskTitle'), applied.title, { title: '' })
  pushFilter('type', t('tasks.typeLabel'), applied.type ? t(`tasks.type.${applied.type}`) : '', {
    type: '',
  })
  if (access.isManager) {
    pushFilter(
      'assignee',
      t('tasks.assignee'),
      appliedAssignee
        ? (assigneeOptions.find((option) => option.value === appliedAssignee)?.label ?? '')
        : '',
      { assignee: '' },
    )
    if (access.isAdmin)
      pushFilter(
        'department',
        t('tasks.department'),
        departmentFilterOptions.find(
          (option) => option.value && option.value === appliedDepartmentId,
        )?.label ?? '',
        { departmentId: '' },
      )
  }
  pushFilter('from', t('tasks.from'), applied.from, { from: '' })
  pushFilter('to', t('tasks.to'), applied.to, { to: '' })
  if (applied.createdByMe)
    activeFilters.push({
      id: 'created',
      label: t('tasks.createdByMeOnly'),
      value: '✓',
      onRemove: () => patch({ createdByMe: false }),
    })
  const moreCount =
    Number(Boolean(applied.from)) + Number(Boolean(applied.to)) + Number(applied.createdByMe)

  return (
    <section className="space-y-6">
      <PageHeader
        breadcrumb={t('tasks.breadcrumb')}
        title={t('tasks.title')}
        description={access.isManager ? t('tasks.subtitleManager') : t('tasks.subtitle')}
        actions={
          access.can('tasks.create') ? (
            <Button asChild>
              <Link to={paths.taskNew}>
                <Plus aria-hidden="true" />
                {t('tasks.create')}
              </Link>
            </Button>
          ) : null
        }
      />

      <section
        ref={resultsRef}
        className="relative scroll-mt-4 overflow-hidden rounded-xl border border-border bg-card shadow-card"
      >
        {tasksQuery.isFetching && !tasksQuery.isLoading && (
          <div aria-hidden="true" className="absolute inset-x-0 top-0 h-0.5 overflow-hidden">
            <div className="grid-progress h-full w-1/3 bg-primary" />
          </div>
        )}
        <div
          role="search"
          aria-label={t('tasks.filters')}
          className="flex flex-wrap items-center gap-2 border-b border-border px-3 py-3 sm:px-4"
        >
          <DebouncedSearch
            value={applied.title}
            onChange={(title) => patch({ title })}
            placeholder={t('tasks.titlePlaceholder')}
          />
          <Select
            aria-label={t('tasks.typeLabel')}
            value={applied.type}
            onValueChange={(type) => patch({ type })}
            options={typeOptions}
            className="h-9 w-full sm:w-40"
          />
          {access.isManager && (
            <Select
              aria-label={t('tasks.assignee')}
              value={appliedAssignee}
              onValueChange={(assignee) => patch({ assignee })}
              options={assigneeOptions}
              disabled={managedUsersQuery.isLoading}
              className="h-9 w-full sm:w-44"
            />
          )}
          {access.isManager && (
            <Select
              aria-label={t('tasks.department')}
              value={appliedDepartmentId}
              onValueChange={(departmentId) => patch({ departmentId })}
              options={departmentFilterOptions}
              disabled={lookupsQuery.isLoading || departmentFilterOptions.length <= 1}
              className="h-9 w-full sm:w-44"
            />
          )}
          <Popover>
            <PopoverTrigger asChild>
              <Button type="button" variant="outline" size="sm" className="h-9">
                <CalendarRange aria-hidden="true" />
                {t('tasks.period')}
                {moreCount > 0 && (
                  <span className="grid h-5 min-w-5 place-items-center rounded-full bg-primary px-1 text-[10px] font-bold text-primary-foreground">
                    {moreCount}
                  </span>
                )}
              </Button>
            </PopoverTrigger>
            <PopoverContent align="start" className="w-80">
              <form onSubmit={applyFilters} className="space-y-3">
                <div className="grid grid-cols-2 gap-2">
                  <FilterField label={t('tasks.from')}>
                    <Input
                      type="date"
                      value={draft.from}
                      max={draft.to || undefined}
                      onChange={(event) => update('from', event.target.value)}
                    />
                  </FilterField>
                  <FilterField label={t('tasks.to')}>
                    <Input
                      type="date"
                      value={draft.to}
                      min={draft.from || undefined}
                      onChange={(event) => update('to', event.target.value)}
                    />
                  </FilterField>
                </div>
                <p className="text-xs leading-5 text-muted-foreground">{t('tasks.rangeHint')}</p>
                {rangeInvalid && (
                  <p role="alert" className="text-xs text-destructive">
                    {t('tasks.rangeInvalid')}
                  </p>
                )}
                {access.isManager && (
                  <label className="flex cursor-pointer items-center gap-2 text-sm">
                    <Checkbox
                      checked={draft.createdByMe}
                      onCheckedChange={(value) => update('createdByMe', value === true)}
                    />
                    {t('tasks.createdByMeOnly')}
                  </label>
                )}
                <Button type="submit" size="sm" className="w-full" disabled={rangeInvalid}>
                  {t('table.apply')}
                </Button>
              </form>
            </PopoverContent>
          </Popover>

          <div
            role="group"
            aria-label={t('tasks.viewMode')}
            className="ms-auto inline-flex rounded-lg border border-border bg-muted p-0.5"
          >
            <ViewToggle active={view === 'board'} onClick={() => changeView('board')}>
              <KanbanSquare aria-hidden="true" className="size-3.5" />
              {t('tasks.viewBoard')}
            </ViewToggle>
            <ViewToggle active={view === 'grouped'} onClick={() => changeView('grouped')}>
              <Rows3 aria-hidden="true" className="size-3.5" />
              {t('tasks.viewGrouped')}
            </ViewToggle>
          </div>
        </div>

        <FilterChips filters={activeFilters} onClearAll={clearFilters} />

        {(managedUsersQuery.isError || lookupsQuery.isError) && (
          <p role="alert" className="px-4 pt-3 text-sm text-destructive">
            {t('tasks.assigneesError')}
          </p>
        )}

        {tasksQuery.isLoading || waitingForLookups ? (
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
              // An empty page after the first (stale link): allow going back
              pageNumber > 1 ? (
                <Button type="button" size="sm" onClick={() => goToPage(pageNumber - 1)}>
                  {t('pagination.previous')}
                </Button>
              ) : hasFilters ? (
                <Button type="button" variant="outline" size="sm" onClick={clearFilters}>
                  {t('tasks.clearFilters')}
                </Button>
              ) : null
            }
          />
        ) : (
          <>
            {/* Previous page stays visible (dimmed) until the requested one arrives */}
            <div
              aria-busy={tasksQuery.isPlaceholderData}
              className={cn('transition-opacity', tasksQuery.isPlaceholderData && 'opacity-60')}
            >
              <TaskBoard
                tasks={tasks}
                groups={groups}
                canChangeStatus={canChangeStatus}
                showAssignee={viewingOther}
              />
            </div>
            <Pagination
              pageNumber={pageNumber}
              hasNextPage={Boolean(data?.page?.hasNextPage)}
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
        'inline-flex h-8 items-center gap-1.5 rounded-md px-3 text-xs font-semibold transition-colors',
        active
          ? 'bg-card text-foreground shadow-card'
          : 'text-muted-foreground hover:text-foreground',
      )}
    >
      {children}
    </button>
  )
}

function FilterField({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="block space-y-1.5 text-xs font-semibold text-muted-foreground">
      <span>{label}</span>
      {children}
    </label>
  )
}
