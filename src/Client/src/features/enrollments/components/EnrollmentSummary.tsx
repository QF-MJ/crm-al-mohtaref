import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { AlertCircle, Info, Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { formatAmount, formatCourseDate } from '../lib/format'
import type { Course } from '../types'

interface EnrollmentSummaryProps {
  studentName: string
  guardianName: string
  course?: Course
  payment: number
  errorMessage?: string
  isPending: boolean
  onCancel: () => void
}

export function EnrollmentSummary({
  studentName,
  guardianName,
  course,
  payment,
  errorMessage,
  isPending,
  onCancel,
}: EnrollmentSummaryProps) {
  const { t } = useTranslation()

  return (
    <aside className="overflow-hidden rounded-xl border border-border bg-card lg:sticky lg:top-20">
      <h2 className="border-b border-border px-5 py-3.5 text-sm font-semibold">
        {t('enrollments.summary')}
      </h2>
      <dl className="space-y-3 px-5 py-4 text-sm">
        <Row label={t('enrollments.student')}>{studentName}</Row>
        {guardianName && <Row label={t('enrollments.guardian')}>{guardianName}</Row>}
        <Row label={t('enrollments.course')} empty={!course}>
          {course ? course.name || t('enrollments.unnamedCourse') : t('enrollments.notSelected')}
        </Row>
        {course && (
          <Row label={t('enrollments.startDate')}>
            <span dir="ltr" className="tabular-nums">
              {formatCourseDate(course.startTime)}
            </span>
          </Row>
        )}
        <div className="border-t border-border pt-3">
          <Row label={t('enrollments.paidNow')}>
            <span dir="ltr" className="text-base font-bold tabular-nums">
              {formatAmount(payment)}
            </span>
          </Row>
        </div>
      </dl>
      <p className="flex items-start gap-2 border-t border-border bg-muted px-5 py-3 text-xs leading-5 text-muted-foreground">
        <Info aria-hidden="true" className="mt-0.5 size-3.5 shrink-0 text-primary" />
        {t('enrollments.statusHint')}
      </p>
      <div className="space-y-3 border-t border-border p-5">
        {errorMessage && (
          <p
            role="alert"
            className="flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2.5 text-sm leading-6 text-rose-800"
          >
            <AlertCircle aria-hidden="true" className="mt-1 size-4 shrink-0" />
            {errorMessage}
          </p>
        )}
        <div className="flex gap-2">
          <Button type="submit" className="flex-1" disabled={isPending}>
            {isPending && <Loader2 aria-hidden="true" className="animate-spin" />}
            {isPending ? t('enrollments.submitting') : t('enrollments.submit')}
          </Button>
          <Button type="button" variant="outline" disabled={isPending} onClick={onCancel}>
            {t('actions.cancel')}
          </Button>
        </div>
      </div>
    </aside>
  )
}

function Row({ label, empty, children }: { label: string; empty?: boolean; children: ReactNode }) {
  return (
    <div className="flex items-baseline justify-between gap-4">
      <dt className="shrink-0 text-muted-foreground">{label}</dt>
      <dd
        className={cn(
          'min-w-0 text-end',
          empty ? 'text-muted-foreground' : 'font-medium text-foreground',
        )}
      >
        {children}
      </dd>
    </div>
  )
}
