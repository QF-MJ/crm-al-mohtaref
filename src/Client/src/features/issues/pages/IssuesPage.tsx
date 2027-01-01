import { useMemo, useState, type FormEvent } from 'react'
import { toSearchParams, usePersistedSearchParams } from '@/hooks/usePersistedSearchParams'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { CalendarRange, Headset, Plus, Send, Tags, UserRound } from 'lucide-react'
import { Button, buttonVariants } from '@/components/ui/button'
import { PageHeader } from '@/components/common/PageHeader'
import { EmptyState } from '@/components/common/EmptyState'
import { ErrorState } from '@/components/common/ErrorState'
import { TableSkeleton } from '@/components/common/TableSkeleton'
import { Pagination } from '@/components/common/Pagination'
import { ListCard, ListToolbar, ToolbarSearch } from '@/components/common/ListToolbar'
import { ClearFiltersButton, FilterPill, OptionList } from '@/components/common/FilterPill'
import { paths } from '@/app/router/paths'
import { useAccess } from '@/permissions/useAccess'
import { useAuthStore } from '@/stores/auth.store'
import { useIssues } from '../api/issues.queries'
import { IssueStatusBadge } from '../components/IssueStatusBadge'
import { formatIssueDate } from '../lib/dates'
import {
  ESCALATION_LEVELS,
  ISSUE_STATUSES,
  ISSUE_TYPES,
  type EscalationLevel,
  type IssueFilters,
  type IssueListItem,
  type IssueStatus,
  type IssueType,
} from '../types'

// الموظف لا يملك عرض كل المشاكل (الباك يرجع 403)، فيختار بين ما أُسند إليه وما أنشأه
type Scope = 'all' | 'assigned' | 'created'

type ListFilters = Omit<IssueFilters, 'assignedToUserId' | 'createdByUserId'>

const pick = <T extends string>(list: readonly T[], value: string | null): T | undefined =>
  list.find((item) => item === value)

// النطاق والفلاتر ورقم الصفحة في الرابط (و sessionStorage)، فتبقى عند فتح مشكلة ثم الرجوع
function filtersFromParams(params: URLSearchParams): ListFilters {
  const page = Number(params.get('page'))
  return {
    pageNumber: Number.isInteger(page) && page > 1 ? page : 1,
    title: params.get('title') || undefined,
    status: pick(ISSUE_STATUSES, params.get('status')),
    issueType: pick(ISSUE_TYPES, params.get('type')),
    escalationLevel: pick(ESCALATION_LEVELS, params.get('escalation')),
    contactName: params.get('contact') || undefined,
    startDate: params.get('from') || undefined,
    endDate: params.get('to') || undefined,
  }
}

function paramsFromState(scope: Scope, filters: ListFilters) {
  return toSearchParams({
    scope,
    title: filters.title,
    status: filters.status,
    type: filters.issueType,
    escalation: filters.escalationLevel,
    contact: filters.contactName,
    from: filters.startDate,
    to: filters.endDate,
    page: filters.pageNumber > 1 ? filters.pageNumber : undefined,
  })
}

// شاشة 22 في التصميم (قضايا خدمة العملاء) بما يدعمه GET /api/issues.
// الترتيب والفلترة بالتاريخ على موعد المهمة المرتبطة (مقصود من الباك).
// النوع والتصعيد فلاتر فقط: IssueDto لا يعيدهما، فلا نعرضهما كأعمدة.
export function IssuesPage() {
  const { t, i18n } = useTranslation()
  const access = useAccess()
  const userId = useAuthStore((state) => state.user?.id)
  const manageAll = access.can('issues.manageAll')

  const scopes: Scope[] = manageAll ? ['all', 'assigned', 'created'] : ['assigned', 'created']
  // مفتاح لكل مستخدم: من يسجّل الدخول بعد غيره في نفس التبويب لا يرث فلاتره
  const [params, setParams] = usePersistedSearchParams(`issues:${userId ?? ''}`)
  const scope = pick(scopes, params.get('scope')) ?? scopes[0]
  const filters = useMemo(() => filtersFromParams(params), [params])
  const setFilters = (next: ListFilters | ((current: ListFilters) => ListFilters)) =>
    setParams(paramsFromState(scope, typeof next === 'function' ? next(filters) : next))

  const request: IssueFilters = {
    ...filters,
    assignedToUserId: scope === 'assigned' ? userId : undefined,
    createdByUserId: scope === 'created' ? userId : undefined,
  }
  // بدون معرّف المستخدم لا يمكن للموظف طلب أي نطاق مسموح
  const issuesQuery = useIssues(request, scope === 'all' || Boolean(userId))

  const patchFilters = (patch: Partial<ListFilters>) =>
    setFilters((current) => ({ ...current, ...patch, pageNumber: 1 }))
  const clearFilters = () => setFilters({ pageNumber: 1 })
  const goToPage = (pageNumber: number) =>
    setFilters((current) => ({ ...current, pageNumber: Math.max(1, pageNumber) }))
  const changeScope = (next: Scope) =>
    setParams(paramsFromState(next, { ...filters, pageNumber: 1 }))

  // التبويبات تملك فلتر الحالة، فزر المسح في الشريط يخص باقي الفلاتر
  const hasToolbarFilters = Boolean(
    filters.title ||
    filters.issueType ||
    filters.escalationLevel ||
    filters.contactName ||
    filters.startDate ||
    filters.endDate,
  )
  const hasFilters = hasToolbarFilters || Boolean(filters.status)
  const pageNumber = filters.pageNumber
  const items = issuesQuery.data?.items ?? []
  const dateLabel = [filters.startDate, filters.endDate]
    .map((value) => (value ? formatIssueDate(value, i18n.language) : '…'))
    .join(' – ')

  return (
    <section className="space-y-4">
      <PageHeader
        icon={Headset}
        breadcrumb={t('issues.breadcrumb')}
        title={t('issues.title')}
        description={t('issues.subtitle')}
        actions={
          access.can('issues.create') ? (
            <Link to={paths.issuesNew} className={buttonVariants()}>
              <Plus aria-hidden="true" />
              {t('issues.create')}
            </Link>
          ) : null
        }
      />

      <div
        role="tablist"
        aria-label={t('issues.scope.label')}
        className="inline-flex flex-wrap gap-1 rounded-xl border border-border bg-card p-1"
      >
        {scopes.map((value) => (
          <button
            key={value}
            type="button"
            role="tab"
            aria-selected={scope === value}
            onClick={() => changeScope(value)}
            className={`rounded-lg px-3 py-1.5 text-sm transition-colors ${
              scope === value
                ? 'bg-primary font-semibold text-primary-foreground'
                : 'text-muted-foreground hover:bg-muted hover:text-foreground'
            }`}
          >
            {t(`issues.scope.${value}`)}
          </button>
        ))}
      </div>

      <ListCard>
        <div
          role="tablist"
          aria-label={t('issues.status')}
          className="flex gap-1 overflow-x-auto border-b border-border px-3 pt-2"
        >
          {(['', ...ISSUE_STATUSES] as const).map((value) => {
            const active = (filters.status ?? '') === value
            return (
              <button
                key={value || 'all'}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => patchFilters({ status: (value || undefined) as IssueStatus })}
                className={`-mb-px shrink-0 whitespace-nowrap border-b-2 px-2.5 pb-2 pt-1 text-sm transition-colors ${
                  active
                    ? 'border-primary font-semibold text-foreground'
                    : 'border-transparent text-muted-foreground hover:text-foreground'
                }`}
              >
                {value ? t(`issues.statuses.${value}`) : t('issues.allStatuses')}
              </button>
            )
          })}
        </div>

        <ListToolbar
          end={
            issuesQuery.data && (
              <span className="text-xs text-muted-foreground">
                {t('issues.pageCount', { count: items.length })}
              </span>
            )
          }
        >
          <ToolbarSearch
            value={filters.title ?? ''}
            onChange={(title) => patchFilters({ title: title.trim() ? title : undefined })}
            placeholder={t('issues.searchPlaceholder')}
          />
          <FilterPill
            icon={CalendarRange}
            label={t('issues.dateRange.label')}
            value={filters.startDate || filters.endDate ? dateLabel : undefined}
            onClear={() => patchFilters({ startDate: undefined, endDate: undefined })}
          >
            {(close) => (
              <DateRangeForm
                startDate={filters.startDate ?? ''}
                endDate={filters.endDate ?? ''}
                onApply={(startDate, endDate) => {
                  patchFilters({
                    startDate: startDate || undefined,
                    endDate: endDate || undefined,
                  })
                  close()
                }}
              />
            )}
          </FilterPill>
          <FilterPill
            icon={UserRound}
            label={t('issues.contactFilter.label')}
            value={filters.contactName}
            onClear={() => patchFilters({ contactName: undefined })}
          >
            {(close) => (
              <TextFilterForm
                value={filters.contactName ?? ''}
                placeholder={t('issues.contactFilter.placeholder')}
                hint={t('issues.contactFilter.hint')}
                onApply={(contactName) => {
                  patchFilters({ contactName: contactName || undefined })
                  close()
                }}
              />
            )}
          </FilterPill>
          <FilterPill
            icon={Tags}
            label={t('issues.type')}
            value={filters.issueType ? t(`issues.types.${filters.issueType}`) : undefined}
            onClear={() => patchFilters({ issueType: undefined })}
          >
            {(close) => (
              <OptionList
                options={ISSUE_TYPES.map((value) => ({ value, label: t(`issues.types.${value}`) }))}
                value={filters.issueType ?? ''}
                onSelect={(value) => {
                  patchFilters({ issueType: value as IssueType })
                  close()
                }}
              />
            )}
          </FilterPill>
          <FilterPill
            icon={Send}
            label={t('issues.escalation.label')}
            value={
              filters.escalationLevel
                ? t(`issues.escalation.levels.${filters.escalationLevel}`)
                : undefined
            }
            onClear={() => patchFilters({ escalationLevel: undefined })}
          >
            {(close) => (
              <OptionList
                options={ESCALATION_LEVELS.map((value) => ({
                  value,
                  label: t(`issues.escalation.levels.${value}`),
                }))}
                value={filters.escalationLevel ?? ''}
                onSelect={(value) => {
                  patchFilters({ escalationLevel: value as EscalationLevel })
                  close()
                }}
              />
            )}
          </FilterPill>
          {hasToolbarFilters && <ClearFiltersButton onClick={clearFilters} />}
        </ListToolbar>

        {issuesQuery.isLoading ? (
          <TableSkeleton rows={6} columns={4} />
        ) : issuesQuery.isError ? (
          <ErrorState
            error={issuesQuery.error}
            onRetry={() => void issuesQuery.refetch()}
            isRetrying={issuesQuery.isFetching}
          />
        ) : items.length === 0 ? (
          <EmptyState
            icon={Headset}
            title={hasFilters ? t('issues.emptyFiltered') : t(`issues.empty.${scope}`)}
            description={hasFilters ? t('issues.emptyFilteredHint') : t('issues.emptyHint')}
            action={
              pageNumber > 1 || hasFilters ? (
                <div className="flex flex-wrap justify-center gap-2">
                  {pageNumber > 1 && (
                    <Button type="button" size="sm" onClick={() => goToPage(pageNumber - 1)}>
                      {t('pagination.previous')}
                    </Button>
                  )}
                  {hasFilters && (
                    <Button type="button" variant="outline" size="sm" onClick={clearFilters}>
                      {t('issues.clearFilters')}
                    </Button>
                  )}
                </div>
              ) : null
            }
          />
        ) : (
          <>
            <div
              className={`relative overflow-x-auto transition-opacity ${issuesQuery.isFetching ? 'opacity-60' : ''}`}
            >
              <table className="ws-table min-w-[640px]">
                <thead>
                  <tr>
                    <th scope="col">{t('issues.columns.issue')}</th>
                    <th scope="col" className="w-36">
                      {t('issues.status')}
                    </th>
                    <th scope="col" className="w-44">
                      {t('issues.assignedTo')}
                    </th>
                    <th scope="col" className="w-36">
                      {t('issues.columns.taskEnd')}
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((issue) => (
                    <IssueRow key={issue.id} issue={issue} />
                  ))}
                </tbody>
              </table>
            </div>

            <Pagination
              pageNumber={pageNumber}
              hasNextPage={Boolean(issuesQuery.data?.page.hasNextPage)}
              isFetching={issuesQuery.isFetching}
              onPrevious={() => goToPage(pageNumber - 1)}
              onNext={() => goToPage(pageNumber + 1)}
            />
          </>
        )}
      </ListCard>
    </section>
  )
}

function IssueRow({ issue }: { issue: IssueListItem }) {
  const { t, i18n } = useTranslation()
  const title = issue.title || t('issues.untitled')
  const endDate = formatIssueDate(issue.endTime, i18n.language)

  return (
    <tr>
      <td>
        <div className="flex min-w-0 flex-col items-start gap-1">
          <Link
            to={paths.issue(issue.id)}
            className="inline-block max-w-full truncate align-top font-semibold text-foreground hover:text-primary hover:underline"
            dir="auto"
            title={title}
          >
            {title}
          </Link>
          <Link to={paths.issue(issue.id)} className="text-xs text-primary hover:underline">
            {t('issues.openDetails')}
          </Link>
        </div>
      </td>
      <td>
        <IssueStatusBadge status={issue.status} fallbackLabel={issue.statusLabel} />
      </td>
      <td className="text-foreground/75" dir="auto">
        {issue.assignedToUserFullName || (
          <span className="text-xs text-muted-foreground">{t('issues.unassigned')}</span>
        )}
      </td>
      <td className="tabular-nums text-foreground/75">{endDate || '—'}</td>
    </tr>
  )
}

// بحث نصي داخل فلتر (اسم جهة الاتصال): يُطبّق عند الضغط على "تطبيق" أو Enter
function TextFilterForm({
  value,
  placeholder,
  hint,
  onApply,
}: {
  value: string
  placeholder: string
  hint: string
  onApply: (value: string) => void
}) {
  const { t } = useTranslation()
  const [draft, setDraft] = useState(value)

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    onApply(draft.trim())
  }

  return (
    <form onSubmit={submit} className="w-64 space-y-2.5 p-2.5">
      <p className="text-xs leading-5 text-muted-foreground">{hint}</p>
      <input
        autoFocus
        dir="auto"
        value={draft}
        onChange={(event) => setDraft(event.target.value)}
        placeholder={placeholder}
        aria-label={placeholder}
        className="h-9 w-full rounded-lg border border-input bg-card px-3 text-sm outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/30"
      />
      <Button type="submit" size="sm" className="w-full">
        {t('shell.apply')}
      </Button>
    </form>
  )
}

// فترة على مواعيد المهمة المرتبطة؛ GetIssuesQueryValidator يرفض نهاية قبل البداية
function DateRangeForm({
  startDate,
  endDate,
  onApply,
}: {
  startDate: string
  endDate: string
  onApply: (startDate: string, endDate: string) => void
}) {
  const { t } = useTranslation()
  const [start, setStart] = useState(startDate)
  const [end, setEnd] = useState(endDate)
  const invalid = Boolean(start && end && end < start)

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!invalid) onApply(start, end)
  }

  const inputClass =
    'h-9 w-full rounded-lg border border-input bg-card px-3 text-sm outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/30'

  return (
    <form onSubmit={submit} className="w-64 space-y-2.5 p-2.5">
      <p className="text-xs leading-5 text-muted-foreground">{t('issues.dateRange.hint')}</p>
      <label className="block space-y-1 text-xs text-muted-foreground">
        {t('issues.dateRange.from')}
        <input
          type="date"
          value={start}
          onChange={(event) => setStart(event.target.value)}
          className={inputClass}
        />
      </label>
      <label className="block space-y-1 text-xs text-muted-foreground">
        {t('issues.dateRange.to')}
        <input
          type="date"
          value={end}
          min={start || undefined}
          onChange={(event) => setEnd(event.target.value)}
          className={inputClass}
        />
      </label>
      {invalid && (
        <p role="alert" className="text-xs text-destructive">
          {t('validation.endBeforeStart')}
        </p>
      )}
      <Button type="submit" size="sm" className="w-full" disabled={invalid}>
        {t('shell.apply')}
      </Button>
    </form>
  )
}
