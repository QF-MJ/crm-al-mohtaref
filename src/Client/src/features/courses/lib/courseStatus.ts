import { parseApiDate } from '@/features/tasks'
import type { CourseTimeStatus } from '../types'

// نفس منطق فلاتر الباك (IsGoingOn / IsFinished في CourseRepository):
// منتهي = الآن بعد النهاية، جارٍ = الآن بين البداية والنهاية، قادم = قبل البداية
export function courseTimeStatus(
  startTime: string,
  endTime: string,
  now: Date = new Date(),
): CourseTimeStatus {
  const start = parseApiDate(startTime)
  const end = parseApiDate(endTime)
  if (end && now > end) return 'finished'
  if (start && now >= start) return 'ongoing'
  return 'upcoming'
}

export const COURSE_TIME_STATUSES: CourseTimeStatus[] = ['upcoming', 'ongoing', 'finished']
