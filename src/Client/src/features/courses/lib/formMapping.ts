import { apiDateToInput, inputToApiDate } from '@/features/tasks'
import type { CourseDetails, CourseRequest } from '../types'
import type { CourseFormValues } from '../schemas/course.schema'
import { daysFromMask, maskFromDays } from './days'

/** تفاصيل الكورس (GET) → قيم الفورم للتعديل */
export function toCourseFormValues(course: CourseDetails): CourseFormValues {
  return {
    name: course.name,
    campaignId: course.campaignId,
    trackId: course.trackId,
    startTime: apiDateToInput(course.startTime),
    endTime: apiDateToInput(course.endTime),
    fees: String(course.fees),
    maxCapacity: course.maxCapacity > 0 ? String(course.maxCapacity) : '',
    days: daysFromMask(course.days),
    whatsappGroupLink: course.whatsappGroupLink,
  }
}

/** قيم الفورم → جسم POST/PUT (التواريخ بالوقت المحلي بلا Z كما يخزنها الباك) */
export function toCourseRequest(values: CourseFormValues): CourseRequest {
  return {
    courseName: values.name.trim(),
    startTime: inputToApiDate(values.startTime),
    endTime: inputToApiDate(values.endTime),
    fees: Number(values.fees),
    trackId: values.trackId,
    campaignId: values.campaignId,
    maxCapacity: Number(values.maxCapacity),
    days: maskFromDays(values.days),
    whatsappGroupLink: values.whatsappGroupLink.trim(),
  }
}
