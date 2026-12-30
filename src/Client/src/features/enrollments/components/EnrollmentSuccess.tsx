import { useEffect, useRef } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { CircleCheck } from 'lucide-react'
import { paths } from '@/app/router/paths'
import { Button, buttonVariants } from '@/components/ui/button'
import { formatAmount, formatCourseDate } from '../lib/format'
import type { Course } from '../types'

export interface EnrollmentResult {
  studentId: string
  studentName: string
  course: Course
  payment: number
}

export function EnrollmentSuccess({
  result,
  onAnother,
}: {
  result: EnrollmentResult
  onAnother: () => void
}) {
  const { t } = useTranslation()
  const headingRef = useRef<HTMLHeadingElement>(null)

  useEffect(() => headingRef.current?.focus(), [])

  return (
    <div className="ui-fade-up mx-auto max-w-2xl overflow-hidden rounded-xl border border-border bg-card">
      <div className="flex items-start gap-3 p-6">
        <CircleCheck aria-hidden="true" className="mt-0.5 size-7 shrink-0 text-primary" />
        <div className="min-w-0">
          <h2 ref={headingRef} tabIndex={-1} className="text-lg font-bold outline-none">
            {t('enrollments.successTitle', { name: result.studentName })}
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            <bdi>{result.course.name}</bdi>
          </p>
        </div>
      </div>
      <dl className="grid grid-cols-2 border-t border-border">
        <div className="border-e border-border px-6 py-4">
          <dt className="text-xs text-muted-foreground">{t('enrollments.startDate')}</dt>
          <dd className="mt-1 font-bold tabular-nums">
            <bdi dir="ltr">{formatCourseDate(result.course.startTime)}</bdi>
          </dd>
        </div>
        <div className="px-6 py-4">
          <dt className="text-xs text-muted-foreground">{t('enrollments.paidNow')}</dt>
          <dd className="mt-1 font-bold tabular-nums">{formatAmount(result.payment)}</dd>
        </div>
      </dl>
      <div className="flex flex-wrap gap-2 border-t border-border p-6">
        <Link
          to={`${paths.studentProfile(result.studentId)}?section=enrollments`}
          className={buttonVariants()}
        >
          {t('enrollments.openProfile')}
        </Link>
        <Button type="button" variant="outline" onClick={onAnother}>
          {t('enrollments.another')}
        </Button>
      </div>
    </div>
  )
}
