import { z } from 'zod'
import { parseApiDate } from '@/features/tasks'

// نفس قواعد CreateCourseCommandValidator و UpdateCourseCommandValidator في الباك.
// الرسائل مفاتيح ترجمة (courses.validation.* أو validation.*).

export const COURSE_NAME_MAX = 200

// رابط مجموعة واتساب: https فقط، والمضيف chat.whatsapp.com أو wa.me (BeValidWhatsappLink)
export function isValidWhatsappLink(value: string): boolean {
  try {
    const url = new URL(value)
    const host = url.hostname.toLowerCase()
    return url.protocol === 'https:' && (host === 'chat.whatsapp.com' || host === 'wa.me')
  } catch {
    return false
  }
}

export const courseFormSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(1, 'validation.required')
      .max(COURSE_NAME_MAX, 'validation.maxLength'),
    campaignId: z.string().min(1, 'courses.validation.campaignRequired'),
    trackId: z.string().min(1, 'courses.validation.trackRequired'),
    // قيم <input type="datetime-local">
    startTime: z
      .string()
      .min(1, 'validation.required')
      .refine((value) => Boolean(parseApiDate(value)), 'validation.invalidDate'),
    endTime: z
      .string()
      .min(1, 'validation.required')
      .refine((value) => Boolean(parseApiDate(value)), 'validation.invalidDate'),
    // نص في الحقل ثم رقم عند الإرسال، حتى تظهر رسالة واضحة للقيم غير الرقمية
    fees: z
      .string()
      .trim()
      .min(1, 'validation.required')
      .refine((value) => Number.isFinite(Number(value)), 'courses.validation.feesNumber')
      .refine((value) => Number(value) >= 0, 'courses.validation.feesMin')
      // decimal(18,2) في قاعدة البيانات
      .refine((value) => /^\d{1,16}(\.\d{1,2})?$/.test(value), 'courses.validation.feesPrecision'),
    maxCapacity: z
      .string()
      .trim()
      .min(1, 'validation.required')
      .refine((value) => /^\d+$/.test(value) && Number(value) > 0, 'courses.validation.capacityMin')
      .refine((value) => Number(value) <= 2_147_483_647, 'courses.validation.capacityMax'),
    days: z.array(z.string()).min(1, 'courses.validation.daysRequired'),
    whatsappGroupLink: z
      .string()
      .trim()
      .min(1, 'validation.required')
      .refine(isValidWhatsappLink, 'courses.validation.whatsappLink'),
  })
  // EndTime >= StartTime
  .refine(
    (values) => {
      const start = parseApiDate(values.startTime)
      const end = parseApiDate(values.endTime)
      return !start || !end || end >= start
    },
    { path: ['endTime'], message: 'courses.validation.endBeforeStart' },
  )

export type CourseFormValues = z.infer<typeof courseFormSchema>

export const emptyCourseFormValues: CourseFormValues = {
  name: '',
  campaignId: '',
  trackId: '',
  startTime: '',
  endTime: '',
  fees: '',
  maxCapacity: '',
  days: [],
  whatsappGroupLink: '',
}
