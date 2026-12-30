import { z } from 'zod'

const toLatinDigits = (value: string) =>
  value
    .replace(/[٠-٩]/g, (digit) => String(digit.charCodeAt(0) - 0x0660))
    .replace(/٫/g, '.')
    .replace(/[,٬\s]/g, '')

// Same limits as CreateEnrolmentCommandValidator: decimal(18, 2), zero or more
export const enrollmentSchema = z.object({
  campaignId: z.string().min(1, 'enrollments.validation.campaign'),
  courseId: z.string().min(1, 'enrollments.validation.course'),
  payment: z
    .string()
    .transform(toLatinDigits)
    .refine((value) => value === '' || /^\d{1,16}(\.\d{1,2})?$/.test(value), {
      message: 'enrollments.validation.payment',
    }),
})

export type EnrollmentFormValues = z.infer<typeof enrollmentSchema>
