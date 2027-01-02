import { useMemo, useRef, useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import {
  Building2,
  CalendarRange,
  Columns3,
  ListChecks,
  ListTree,
  Plus,
  Shapes,
  UserRound,
} from 'lucide-react'
import { Button, buttonVariants } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import type { SelectOption } from '@/components/ui/select'
import { PageHeader } from '@/components/common/PageHeader'
import { EmptyState } from '@/components/common/EmptyState'
import { ErrorState } from '@/components/common/ErrorState'
import { TableSkeleton } from '@/components/common/TableSkeleton'
import { Pagination } from '@/components/common/Pagination'
import { FilterField, ListCard, ListToolbar, ToolbarSearch } from '@/components/common/ListToolbar'
import { ClearFiltersButton, FilterPill, OptionList } from '@/components/common/FilterPill'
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
  const lookupsQuery = useLookups(access.isManager)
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

  // The assignee menu lists only the employees of the picked department
  const departmentUsersQuery = useManagedUsers(
    userId,
    access.isManager && Boolean(appliedDepartmentId),
    appliedDepartmentId,
  )
  const assignableUsers = appliedDepartmentId
    ? (departmentUsersQuery.data ?? managedUsersQuery.data)
    : managedUsersQuery.data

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
    const others = (assignableUsers ?? []).filter(
      (user) => user.id.toLowerCase() !== userId.toLowerCase(),
    )
    return [
      { value: '', label: t('tasks.assigneeAny') },
      { value: 'mine', label: t('tasks.myTasks') },
      ...others.map((user) => ({ value: String(user.id), label: user.name })),
    ]
  }, [assignableUsers, userId, t])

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
  const applyPeriod = () => {
    if (rangeInvalid) return
    patch({ from: draft.from, to: draft.to, createdByMe: draft.createdByMe })
  }

  const pillOptions = (options: SelectOption[]) => options.filter((option) => option.value !== '')
  const labelOf = (options: SelectOption[], value: string) =>
    value ? options.find((option) => option.value === value)?.label : undefined
  const periodLabel = [
    [applied.from, applied.to].filter(Boolean).join(' ← '),
    applied.createdByMe ? t('tasks.createdByMeOnly') : '',
  ]
    .filter(Boolean)
    .join('، ')

  return (
    <section className="space-y-4">
      <PageHeader
        icon={ListChecks}
        breadcrumb={t('tasks.breadcrumb')}
        title={t('tasks.title')}
        description={access.isManager ? t('tasks.subtitleManager') : t('tasks.subtitle')}
        actions={
          access.can('tasks.create') ? (
            <Link to={paths.taskNew} className={buttonVariants()}>
              <Plus aria-hidden="true" />
              {t('tasks.create')}
            </Link>
          ) : null
        }
      />

      <ListCard className="scroll-mt-4">
        <section ref={resultsRef} aria-label={t('tasks.filters')}>
          <ListToolbar
            end={
              <div
                role="group"
                aria-label={t('tasks.viewMode')}
                className="inline-flex rounded-md border border-border bg-muted p-0.5"
              >
                <ViewToggle active={view === 'board'} onClick={() => changeView('board')}>
                  <Columns3 aria-hidden="true" className="size-3.5" />
                  {t('tasks.viewBoard')}
                </ViewToggle>
                <ViewToggle active={view === 'grouped'} onClick={() => changeView('grouped')}>
                  <ListTree aria-hidden="true" className="size-3.5" />
                  {t('tasks.viewGrouped')}
                </ViewToggle>
              </div>
            }
          >
            <ToolbarSearch
              value={applied.title}
              onChange={(title) => patch({ title })}
              placeholder={t('tasks.searchPlaceholder')}
            />
            <FilterPill
              icon={Shapes}
              label={t('tasks.typeLabel')}
              value={labelOf(typeOptions, applied.type)}
              onClear={() => patch({ type: '' })}
            >
              {(close) => (
                <OptionList
                  options={pillOptions(typeOptions)}
                  value={applied.type}
                  onSelect={(type) => {
                    patch({ type })
                    close()
                  }}
                />
              )}
            </FilterPill>
            {access.isManager && departmentFilterOptions.length > 1 && (
              <FilterPill
                icon={Building2}
                label={t('tasks.department')}
                value={labelOf(departmentFilterOptions, resolveDepartment(applied.departmentId))}
                onClear={access.isAdmin ? () => patch({ departmentId: '' }) : undefined}
              >
                {(close) => (
                  <OptionList
                    options={pillOptions(departmentFilterOptions)}
                    value={resolveDepartment(applied.departmentId)}
                    onSelect={(departmentId) => {
                      patch({ departmentId })
                      close()
                    }}
                  />
                )}
              </FilterPill>
            )}
            {access.isManager && (
              <FilterPill
                icon={UserRound}
                label={t('tasks.assignee')}
                value={labelOf(assigneeOptions, resolveAssignee(applied.assignee))}
                onClear={() => patch({ assignee: '' })}
              >
                {(close) => (
                  <OptionList
                    options={pillOptions(assigneeOptions)}
                    value={resolveAssignee(applied.assignee)}
                    onSelect={(assignee) => {
                      patch({ assignee })
                      close()
                    }}
                  />
                )}
              </FilterPill>
            )}
            <FilterPill
              icon={CalendarRange}
              label={t('tasks.period')}
              value={periodLabel || undefined}
              onClear={() => patch({ from: '', to: '', createdByMe: false })}
              panelClassName="w-80"
            >
              {(close) => (
                <form
                  noValidate
                  className="space-y-3 p-3"
                  onSubmit={(event) => {
                    event.preventDefault()
                    if (rangeInvalid) return
                    applyPeriod()
                    close()
                  }}
                >
                  <div className="grid grid-cols-2 gap-2">
                    <FilterField label={t('tasks.from')}>
                      <Input
                        type="date"
                        value={draft.from}
                        max={draft.to || undefined}
                        onChange={(event) => update('from', event.target.value)}
                        className="h-8 text-sm"
                      />
                    </FilterField>
                    <FilterField label={t('tasks.to')}>
                      <Input
                        type="date"
                        value={draft.to}
                        min={draft.from || undefined}
                        onChange={(event) => update('to', event.target.value)}
                        className="h-8 text-sm"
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
                    <label className="flex cursor-pointer items-center gap-2 text-sm text-foreground/80">
                      <input
                        type="checkbox"
                        checked={draft.createdByMe}
                        onChange={(event) => update('createdByMe', event.target.checked)}
                        className="size-4 cursor-pointer rounded border-slate-300 accent-teal-700"
                      />
                      {t('tasks.createdByMeOnly')}
                    </label>
                  )}
                  <Button type="submit" size="sm" className="w-full" disabled={rangeInvalid}>
                    {t('shell.apply')}
                  </Button>
                </form>
              )}
            </FilterPill>
            {hasFilters && <ClearFiltersButton onClick={clearFilters} />}
          </ListToolbar>
        </section>

        {(managedUsersQuery.isError || lookupsQuery.isError) && (
          <p role="alert" className="border-b border-border px-3 py-2 text-xs text-destructive">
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
              // صفحة فارغة بعد الأولى (مثلاً رابط قديم أو تغيّرت المهام): نسمح بالرجوع
              pageNumber > 1 ? (
                <Button type="button" size="sm" onClick={() => goToPage(pageNumber - 1)}>
                  {t('pagination.previous')}
                </Button>
              ) : null
            }
          />
        ) : (
          <>
            {/* الصفحة السابقة تبقى ظاهرة (باهتة) حتى تصل الصفحة المطلوبة */}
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
      </ListCard>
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
        'inline-flex h-7 items-center gap-1.5 rounded px-2.5 text-xs font-medium transition-colors',
        active
          ? 'bg-card text-foreground ring-1 ring-border'
          : 'text-muted-foreground hover:text-foreground',
      )}
    >
      {children}
    </button>
  )
}
