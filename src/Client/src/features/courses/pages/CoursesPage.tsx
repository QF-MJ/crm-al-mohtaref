import { useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useSearchParams } from 'react-router-dom'
import { BookOpen, CalendarDays, Info, Plus, Users } from 'lucide-react'
import { Button, buttonVariants } from '@/components/ui/button'
import { PageHeader } from '@/components/common/PageHeader'
import { EmptyState } from '@/components/common/EmptyState'
import { ErrorState } from '@/components/common/ErrorState'
import { TableSkeleton } from '@/components/common/TableSkeleton'
import { Pagination } from '@/components/common/Pagination'
import { ListCard, ListToolbar, ToolbarSearch } from '@/components/common/ListToolbar'
import {
  ClearFiltersButton,
  FilterPill,
  MultiOptionList,
  OptionList,
} from '@/components/common/FilterPill'
import { paths } from '@/app/router/paths'
import { useAccess } from '@/permissions/useAccess'
import { formatDate } from '@/features/tasks'
import { useCourses } from '../api/courses.queries'
import { CourseDaysChips, CourseStatusBadge } from '../components/CourseBadges'
import { COURSE_TIME_STATUSES } from '../lib/courseStatus'
import { ALL_DAYS_MASK, COURSE_DAYS, daysFromMask, maskFromDays } from '../lib/days'
import { COURSE_LIST_QUERY_SUPPORTED } from '../lib/listSupport'
import { formatFees } from '../lib/format'
import type { CourseFilters, CourseListItem, CourseTimeStatus } from '../types'

// الفلاتر في الرابط (?page&name&days&status&capacity) حتى تبقى بعد فتح كورس والرجوع
function readFilters(params: URLSearchParams): CourseFilters {
  if (!COURSE_LIST_QUERY_SUPPORTED) return { pageNumber: 1 }
  const page = Number(params.get('page'))
  const days = Number(params.get('days'))
  const status = params.get('status') as CourseTimeStatus | null
  const capacity = params.get('capacity')
  return {
    pageNumber: Number.isInteger(page) && page > 1 ? page : 1,
    name: params.get('name')?.trim() || undefined,
    days: Number.isInteger(days) && days > 0 && days <= ALL_DAYS_MASK ? days : undefined,
    status: status && COURSE_TIME_STATUSES.includes(status) ? status : undefined,
    hasCapacity: capacity === 'available' ? true : capacity === 'full' ? false : undefined,
  }
}

function writeFilters(filters: CourseFilters): URLSearchParams {
  const params = new URLSearchParams()
  if (filters.pageNumber > 1) params.set('page', String(filters.pageNumber))
  if (filters.name) params.set('name', filters.name)
  if (filters.days) params.set('days', String(filters.days))
  if (filters.status) params.set('status', filters.status)
  if (filters.hasCapacity !== undefined)
    params.set('capacity', filters.hasCapacity ? 'available' : 'full')
  return params
}

export function CoursesPage() {
  const { t } = useTranslation()
  const access = useAccess()
  const [searchParams, setSearchParams] = useSearchParams()
  const filters = useMemo(() => readFilters(searchParams), [searchParams])
  const coursesQuery = useCourses(filters)

  const setFilters = (next: CourseFilters) => setSearchParams(writeFilters(next), { replace: true })
  const patchFilters = (patch: Partial<CourseFilters>) =>
    setFilters({ ...filters, ...patch, pageNumber: 1 })
  const clearFilters = () => setFilters({ pageNumber: 1 })
  const goToPage = (pageNumber: number) =>
    setSearchParams(writeFilters({ ...filters, pageNumber: Math.max(1, pageNumber) }))

  const hasFilters = Boolean(
    filters.name || filters.days || filters.status || filters.hasCapacity !== undefined,
  )
  const pageNumber = filters.pageNumber
  const items = coursesQuery.data?.items ?? []

  const dayOptions = COURSE_DAYS.map((day) => ({
    value: day.key,
    label: t(`courses.dayNames.${day.key}`),
  }))
  const selectedDays = daysFromMask(filters.days)
  const capacityOptions = [
    { value: 'available', label: t('courses.capacityFilter.available') },
    { value: 'full', label: t('courses.capacityFilter.full') },
  ]
  const capacityValue =
    filters.hasCapacity === undefined ? '' : filters.hasCapacity ? 'available' : 'full'

  return (
    <section className="space-y-4">
      <PageHeader
        icon={BookOpen}
        breadcrumb={t('courses.breadcrumb')}
        title={t('courses.title')}
        description={t('courses.subtitle')}
        actions={
          access.can('courses.manage') ? (
            <Link to={paths.coursesNew} className={buttonVariants()}>
              <Plus aria-hidden="true" />
              {t('courses.create')}
            </Link>
          ) : null
        }
      />

      <ListCard>
        {COURSE_LIST_QUERY_SUPPORTED && (
          <>
            <div
              role="tablist"
              aria-label={t('courses.status')}
              className="flex gap-1 overflow-x-auto border-b border-border px-3 pt-2"
            >
              {[undefined, ...COURSE_TIME_STATUSES].map((status) => {
                const active = filters.status === status
                return (
                  <button
                    key={status ?? 'all'}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => patchFilters({ status })}
                    className={`-mb-px shrink-0 whitespace-nowrap border-b-2 px-2.5 pb-2 pt-1 text-sm transition-colors ${
                      active
                        ? 'border-primary font-semibold text-foreground'
                        : 'border-transparent text-muted-foreground hover:text-foreground'
                    }`}
                  >
                    {status ? t(`courses.statusTabs.${status}`) : t('courses.statusTabs.all')}
                  </button>
                )
              })}
            </div>

            <ListToolbar
              end={
                coursesQuery.data && (
                  <span className="text-xs text-muted-foreground">
                    {t('courses.pageCount', { count: items.length })}
                  </span>
                )
              }
            >
              <ToolbarSearch
                value={filters.name ?? ''}
                onChange={(name) => patchFilters({ name: name || undefined })}
                placeholder={t('courses.searchPlaceholder')}
              />
              <FilterPill
                icon={CalendarDays}
                label={t('courses.days')}
                value={
                  selectedDays.length
                    ? selectedDays.map((key) => t(`courses.dayShort.${key}`)).join('، ')
                    : undefined
                }
                onClear={() => patchFilters({ days: undefined })}
              >
                {() => (
                  <>
                    <p className="border-b border-border px-3 py-2 text-xs leading-5 text-muted-foreground">
                      {t('courses.daysFilterHint')}
                    </p>
                    <MultiOptionList
                      options={dayOptions}
                      values={selectedDays}
                      onChange={(keys) => patchFilters({ days: maskFromDays(keys) || undefined })}
                    />
                  </>
                )}
              </FilterPill>
              <FilterPill
                icon={Users}
                label={t('courses.capacity')}
                value={capacityValue ? t(`courses.capacityFilter.${capacityValue}`) : undefined}
                onClear={() => patchFilters({ hasCapacity: undefined })}
              >
                {(close) => (
                  <OptionList
                    options={capacityOptions}
                    value={capacityValue}
                    onSelect={(value) => {
                      patchFilters({ hasCapacity: value === 'available' })
                      close()
                    }}
                  />
                )}
              </FilterPill>
              {hasFilters && <ClearFiltersButton onClick={clearFilters} />}
            </ListToolbar>
          </>
        )}

        {coursesQuery.data?.truncated && (
          <p
            role="note"
            className="flex items-center gap-2 border-b border-border bg-amber-50 px-3 py-2 text-xs text-amber-900"
          >
            <Info aria-hidden="true" className="size-3.5 shrink-0" />
            {t('courses.truncatedNote', { count: items.length })}
          </p>
        )}

        {coursesQuery.isLoading ? (
          <TableSkeleton rows={6} columns={7} />
        ) : coursesQuery.isError ? (
          <ErrorState
            error={coursesQuery.error}
            onRetry={() => void coursesQuery.refetch()}
            isRetrying={coursesQuery.isFetching}
          />
        ) : items.length === 0 ? (
          <EmptyState
            icon={BookOpen}
            title={hasFilters ? t('courses.emptyFiltered') : t('courses.empty')}
            description={hasFilters ? t('courses.emptyFilteredHint') : t('courses.emptyHint')}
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
                      {t('courses.clearFilters')}
                    </Button>
                  )}
                </div>
              ) : null
            }
          />
        ) : (
          <>
            <div
              className={`overflow-x-auto transition-opacity ${coursesQuery.isFetching ? 'opacity-60' : ''}`}
            >
              <table className="ws-table min-w-[900px]" data-testid="courses-table">
                <thead>
                  <tr>
                    <th scope="col">{t('courses.name')}</th>
                    <th scope="col">{t('courses.days')}</th>
                    <th scope="col" className="w-32">
                      {t('courses.startDate')}
                    </th>
                    <th scope="col" className="w-32">
                      {t('courses.endDate')}
                    </th>
                    <th scope="col" className="w-28">
                      {t('courses.fees')}
                    </th>
                    <th scope="col" className="w-24">
                      {t('courses.maxCapacityShort')}
                    </th>
                    <th scope="col" className="w-24">
                      {t('courses.status')}
                    </th>
                    <th scope="col" className="w-20">
                      <span className="sr-only">{t('courses.actions')}</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((course) => (
                    <CourseRow key={course.id} course={course} />
                  ))}
                </tbody>
              </table>
            </div>

            {COURSE_LIST_QUERY_SUPPORTED && (
              <Pagination
                pageNumber={pageNumber}
                hasNextPage={Boolean(coursesQuery.data?.page.hasNextPage)}
                isFetching={coursesQuery.isFetching}
                onPrevious={() => goToPage(pageNumber - 1)}
                onNext={() => goToPage(pageNumber + 1)}
              />
            )}
          </>
        )}
      </ListCard>
    </section>
  )
}

function CourseRow({ course }: { course: CourseListItem }) {
  const { t, i18n } = useTranslation()
  const name = course.name || t('courses.untitled')
  return (
    <tr>
      <td>
        <div className="flex items-center gap-2.5">
          <span className="grid size-6 shrink-0 place-items-center rounded-md bg-muted text-muted-foreground">
            <BookOpen aria-hidden="true" className="size-3.5" />
          </span>
          <Link
            to={paths.course(course.id)}
            className="truncate font-semibold text-foreground hover:text-primary hover:underline"
            dir="auto"
            title={name}
          >
            {name}
          </Link>
        </div>
      </td>
      <td>
        <CourseDaysChips days={course.days} />
      </td>
      <td className="tabular-nums text-foreground/75">
        {formatDate(course.startTime, i18n.language)}
      </td>
      <td className="tabular-nums text-foreground/75">
        {formatDate(course.endTime, i18n.language)}
      </td>
      <td className="tabular-nums text-foreground/75">
        <span dir="ltr">{formatFees(course.fees)}</span>
      </td>
      <td className="tabular-nums text-foreground/75">{course.maxCapacity || '—'}</td>
      <td>
        <CourseStatusBadge startTime={course.startTime} endTime={course.endTime} />
      </td>
      <td className="text-end">
        <Link
          to={paths.course(course.id)}
          className={buttonVariants({ variant: 'ghost', size: 'sm' })}
        >
          {t('actions.view')}
        </Link>
      </td>
    </tr>
  )
}
