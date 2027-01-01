import { useTranslation } from 'react-i18next'
import { Badge, type BadgeVariant } from '@/components/ui/badge'
import { cn } from '@/lib/utils'
import { courseTimeStatus } from '../lib/courseStatus'
import { daysFromMask } from '../lib/days'
import type { CourseTimeStatus } from '../types'

const STATUS_VARIANT: Record<CourseTimeStatus, BadgeVariant> = {
  upcoming: 'info',
  ongoing: 'success',
  finished: 'neutral',
}

/** قادم / جارٍ / منتهٍ: محسوبة من تاريخي البداية والنهاية */
export function CourseStatusBadge({ startTime, endTime }: { startTime: string; endTime: string }) {
  const { t } = useTranslation()
  const status = courseTimeStatus(startTime, endTime)
  return <Badge variant={STATUS_VARIANT[status]}>{t(`courses.statuses.${status}`)}</Badge>
}

/** أيام الكورس كشارات صغيرة بترتيب الأسبوع */
export function CourseDaysChips({ days, className }: { days: number; className?: string }) {
  const { t } = useTranslation()
  const keys = daysFromMask(days)
  if (keys.length === 0) return <span className="text-slate-400">—</span>
  return (
    <ul className={cn('flex flex-wrap gap-1', className)} aria-label={t('courses.days')}>
      {keys.map((key) => (
        <li
          key={key}
          className="rounded-md bg-slate-100 px-1.5 py-0.5 text-xs font-medium text-slate-700"
          title={t(`courses.dayNames.${key}`)}
        >
          {t(`courses.dayShort.${key}`)}
        </li>
      ))}
    </ul>
  )
}
