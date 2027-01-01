import type { ReactNode } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import {
  ArrowRight,
  CalendarDays,
  ExternalLink,
  Info,
  MessageCircle,
  Pencil,
  Users,
} from 'lucide-react'
import { PageHeader } from '@/components/common/PageHeader'
import { ErrorState } from '@/components/common/ErrorState'
import { buttonVariants } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { paths } from '@/app/router/paths'
import { useAccess } from '@/permissions/useAccess'
import { formatDateTime } from '@/features/tasks'
import { useCourse } from '../api/courses.queries'
import { CourseDaysChips, CourseStatusBadge } from '../components/CourseBadges'
import { isValidWhatsappLink } from '../schemas/course.schema'
import { formatFees } from '../lib/format'

// يعرض كل ما يعيده GET /api/courses/{id} (CourseDTO)
export function CourseDetailPage() {
  const { t, i18n } = useTranslation()
  const { courseId } = useParams<{ courseId: string }>()
  const access = useAccess()
  const courseQuery = useCourse(courseId)

  if (courseQuery.isLoading) {
    return (
      <section className="space-y-5">
        <PageHeader
          backTo={paths.courses}
          breadcrumb={t('courses.breadcrumb')}
          title={t('courses.detailsTitle')}
        />
        <div
          className="space-y-3 rounded-2xl border border-slate-200 bg-white p-6"
          aria-busy="true"
        >
          {Array.from({ length: 5 }, (_, index) => (
            <div key={index} className="h-10 animate-pulse rounded-lg bg-slate-100" />
          ))}
        </div>
      </section>
    )
  }

  if (!courseId || courseQuery.isError || !courseQuery.data) {
    return (
      <section className="space-y-5">
        <PageHeader
          backTo={paths.courses}
          breadcrumb={t('courses.breadcrumb')}
          title={t('courses.detailsTitle')}
        />
        <div className="rounded-2xl border border-slate-200 bg-white">
          <ErrorState
            error={courseQuery.error ?? { status: 404, message: t('courses.notFound') }}
            onRetry={courseId ? () => void courseQuery.refetch() : undefined}
          />
        </div>
        <BackLink />
      </section>
    )
  }

  const course = courseQuery.data
  const name = course.name || t('courses.untitled')
  const registered = course.registeredStudentsCount
  const capacity = course.maxCapacity
  const remaining = Math.max(0, capacity - registered)
  const percent = capacity > 0 ? Math.min(100, Math.round((registered / capacity) * 100)) : 0
  const full = capacity > 0 && registered >= capacity
  const linkIsValid = isValidWhatsappLink(course.whatsappGroupLink)

  return (
    <section className="space-y-5">
      <PageHeader
        backTo={paths.courses}
        breadcrumb={t('courses.breadcrumb')}
        title={name}
        description={t('courses.detailsSubtitle')}
        actions={
          <div className="flex flex-wrap items-center gap-3">
            <CourseStatusBadge startTime={course.startTime} endTime={course.endTime} />
            {access.can('courses.manage') && (
              <Link to={paths.courseEdit(course.id)} className={buttonVariants()}>
                <Pencil aria-hidden="true" className="size-4" />
                {t('actions.edit')}
              </Link>
            )}
          </div>
        }
      />

      <div className="grid gap-5 lg:grid-cols-[1.4fr_1fr]">
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
          <h2 className="flex items-center gap-2 font-semibold text-slate-900">
            <Info aria-hidden="true" className="size-4 text-slate-400" />
            {t('courses.generalInfo')}
          </h2>
          <dl className="mt-4 grid gap-4 sm:grid-cols-2">
            <DetailItem label={t('courses.name')} value={name} />
            <DetailItem label={t('courses.campaign')} value={course.campaignName} />
            <DetailItem label={t('courses.track')} value={course.trackName} />
            <DetailItem label={t('courses.fees')} value={formatFees(course.fees)} ltr />
          </dl>

          <h2 className="mt-6 flex items-center gap-2 border-t border-slate-100 pt-5 font-semibold text-slate-900">
            <CalendarDays aria-hidden="true" className="size-4 text-slate-400" />
            {t('courses.sections.schedule')}
          </h2>
          <dl className="mt-4 grid gap-4 sm:grid-cols-2">
            <DetailItem
              label={t('courses.startTime')}
              value={formatDateTime(course.startTime, i18n.language)}
            />
            <DetailItem
              label={t('courses.endTime')}
              value={formatDateTime(course.endTime, i18n.language)}
            />
            <DetailItem
              label={t('courses.days')}
              className="sm:col-span-2"
              value={<CourseDaysChips days={course.days} />}
            />
          </dl>
        </section>

        <div className="space-y-5">
          <section
            className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6"
            aria-labelledby="course-seats-title"
          >
            <h2
              id="course-seats-title"
              className="flex items-center gap-2 font-semibold text-slate-900"
            >
              <Users aria-hidden="true" className="size-4 text-slate-400" />
              {t('courses.seats')}
            </h2>
            <p
              className="mt-4 text-2xl font-bold tabular-nums text-slate-900"
              data-testid="course-seats"
            >
              {t('courses.seatsValue', { registered, capacity })}
            </p>
            <div
              role="progressbar"
              aria-label={t('courses.seats')}
              aria-valuemin={0}
              aria-valuemax={capacity}
              aria-valuenow={Math.min(registered, capacity)}
              className="mt-3 h-2 overflow-hidden rounded-full bg-slate-100"
            >
              <div
                className={cn('h-full rounded-full', full ? 'bg-rose-500' : 'bg-teal-600')}
                style={{ width: `${percent}%` }}
              />
            </div>
            <p className={cn('mt-2 text-xs', full ? 'text-rose-700' : 'text-slate-500')}>
              {full ? t('courses.seatsFull') : t('courses.seatsRemaining', { count: remaining })}
            </p>
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
            <h2 className="flex items-center gap-2 font-semibold text-slate-900">
              <MessageCircle aria-hidden="true" className="size-4 text-slate-400" />
              {t('courses.whatsappGroupLink')}
            </h2>
            {course.whatsappGroupLink ? (
              <div className="mt-4 space-y-3">
                <p className="break-all text-sm text-slate-700" dir="ltr">
                  {course.whatsappGroupLink}
                </p>
                {linkIsValid ? (
                  <a
                    href={course.whatsappGroupLink}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={buttonVariants({ variant: 'outline', size: 'sm' })}
                  >
                    <ExternalLink aria-hidden="true" className="size-4" />
                    {t('courses.openWhatsapp')}
                  </a>
                ) : (
                  // روابط البيانات التجريبية ليست روابط واتساب: لا نفتحها، وننبّه أن التعديل يتطلب تصحيحها
                  <p className="text-xs leading-5 text-amber-700">{t('courses.invalidLinkNote')}</p>
                )}
              </div>
            ) : (
              <p className="mt-4 text-sm text-slate-500">{t('courses.noWhatsapp')}</p>
            )}
          </section>
        </div>
      </div>

      <BackLink />
    </section>
  )
}

function DetailItem({
  label,
  value,
  ltr = false,
  className,
}: {
  label: string
  value?: ReactNode
  ltr?: boolean
  className?: string
}) {
  const empty =
    value === undefined || value === null || (typeof value === 'string' && !value.trim())
  return (
    <div className={cn('min-w-0 space-y-1', className)}>
      <dt className="text-xs text-slate-500">{label}</dt>
      <dd className="text-sm font-medium text-slate-800">
        {empty ? '—' : ltr ? <span dir="ltr">{value}</span> : value}
      </dd>
    </div>
  )
}

function BackLink() {
  const { t } = useTranslation()
  return (
    <Link
      to={paths.courses}
      className="inline-flex items-center gap-2 text-sm font-medium text-primary hover:underline"
    >
      <ArrowRight aria-hidden="true" className="size-4" />
      {t('courses.backToList')}
    </Link>
  )
}
