import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { CalendarX2, Search } from 'lucide-react'
import { EmptyState } from '@/components/common/EmptyState'
import { ErrorState } from '@/components/common/ErrorState'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { cn } from '@/lib/utils'
import { useCampaignCourses } from '../api/enrollments.queries'
import { daysUntil, formatCourseDate } from '../lib/format'
import type { Course } from '../types'

const SEARCH_THRESHOLD = 6
const SOON_DAYS = 7

interface CourseListProps {
  campaignId: string
  value: string
  enrolledCourseIds: ReadonlySet<string>
  error?: string
  disabled?: boolean
  onChange: (course: Course) => void
}

export function CourseList({
  campaignId,
  value,
  enrolledCourseIds,
  error,
  disabled,
  onChange,
}: CourseListProps) {
  const { t } = useTranslation()
  const [search, setSearch] = useState('')
  const query = useCampaignCourses(campaignId)
  const courses = query.data ?? []
  const term = search.trim().toLocaleLowerCase()
  const visible = term
    ? courses.filter((course) => course.name.toLocaleLowerCase().includes(term))
    : courses

  return (
    <div role="radiogroup" aria-labelledby="enrollment-course-label" aria-invalid={Boolean(error)}>
      <div className="flex min-h-14 flex-wrap items-center justify-between gap-3 px-5 py-2.5">
        <h2 id="enrollment-course-label" className="text-sm font-semibold text-foreground">
          {t('enrollments.course')}
          {courses.length > 0 && (
            <span className="ms-2 font-normal tabular-nums text-muted-foreground">
              {courses.length}
            </span>
          )}
        </h2>
        {courses.length >= SEARCH_THRESHOLD && (
          <div className="relative w-full sm:w-64">
            <Search
              aria-hidden="true"
              className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
            />
            <Input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              onKeyDown={(event) => event.key === 'Enter' && event.preventDefault()}
              placeholder={t('enrollments.searchCourses')}
              aria-label={t('enrollments.searchCourses')}
              className="ps-9"
            />
          </div>
        )}
      </div>

      {error && (
        <p role="alert" className="px-5 pb-3 text-sm text-destructive">
          {t(error)}
        </p>
      )}

      <div className="border-t border-border">
        {!campaignId ? (
          <p className="px-5 py-10 text-center text-sm text-muted-foreground">
            {t('enrollments.pickCampaignFirst')}
          </p>
        ) : query.isPending ? (
          <div aria-busy="true" aria-label={t('enrollments.loadingCourses')}>
            {[0, 1, 2].map((row) => (
              <div
                key={row}
                className="flex h-16 items-center gap-4 border-b border-border px-5 last:border-0"
              >
                <span className="size-4 animate-pulse rounded-full bg-muted" />
                <span className="h-4 w-2/5 animate-pulse rounded bg-muted" />
                <span className="ms-auto h-4 w-20 animate-pulse rounded bg-muted" />
              </div>
            ))}
          </div>
        ) : query.isError ? (
          <ErrorState
            error={query.error}
            onRetry={() => void query.refetch()}
            isRetrying={query.isFetching}
          />
        ) : courses.length === 0 ? (
          <EmptyState
            icon={CalendarX2}
            title={t('enrollments.noCourses')}
            description={t('enrollments.noCoursesHint')}
          />
        ) : visible.length === 0 ? (
          <p className="px-5 py-10 text-center text-sm text-muted-foreground">
            {t('enrollments.noMatches')}
          </p>
        ) : (
          <ul className="divide-y divide-border">
            {visible.map((course) => (
              <CourseRow
                key={course.id}
                course={course}
                selected={course.id === value}
                enrolled={enrolledCourseIds.has(course.id)}
                disabled={disabled}
                onSelect={() => onChange(course)}
              />
            ))}
          </ul>
        )}
      </div>
    </div>
  )
}

function CourseRow({
  course,
  selected,
  enrolled,
  disabled,
  onSelect,
}: {
  course: Course
  selected: boolean
  enrolled: boolean
  disabled?: boolean
  onSelect: () => void
}) {
  const { t } = useTranslation()
  const days = daysUntil(course.startTime)

  return (
    <li>
      <label
        className={cn(
          'flex min-h-16 items-center gap-4 px-5 py-3 transition-colors has-focus-visible:ring-2 has-focus-visible:ring-inset has-focus-visible:ring-ring/50',
          enrolled ? 'cursor-not-allowed' : 'cursor-pointer',
          selected ? 'bg-brand-softer' : !enrolled && 'hover:bg-muted',
        )}
      >
        <input
          type="radio"
          name="enrollment-course"
          checked={selected}
          disabled={disabled || enrolled}
          onChange={onSelect}
          className="size-4 shrink-0 outline-none checked:accent-primary"
        />
        <span
          className={cn(
            'min-w-0 flex-1 text-sm font-medium',
            enrolled ? 'text-muted-foreground' : 'text-foreground',
          )}
        >
          <bdi>{course.name || t('enrollments.unnamedCourse')}</bdi>
        </span>
        {enrolled ? (
          <Badge>{t('enrollments.alreadyEnrolled')}</Badge>
        ) : (
          <span className="shrink-0 text-end">
            <span className="block text-sm tabular-nums text-foreground">
              <bdi dir="ltr">{formatCourseDate(course.startTime)}</bdi>
            </span>
            {days !== undefined && (
              <span
                className={cn(
                  'block text-xs',
                  days <= SOON_DAYS ? 'text-amber-800' : 'text-muted-foreground',
                )}
              >
                {t('enrollments.startsIn', { count: days })}
              </span>
            )}
          </span>
        )}
      </label>
    </li>
  )
}
