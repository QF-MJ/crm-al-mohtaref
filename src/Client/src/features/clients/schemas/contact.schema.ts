import { z } from 'zod'

// رسائل التحقق مفاتيح ترجمة (لا نصوص عربية داخل المكونات) — انظر i18n/validation.*
const VALIDATION = {
  required: 'validation.required',
  maxLength: 'validation.maxLength',
  phone: 'validation.phone',
} as const

export const CONTACT_NAME_MAX_LENGTH = 150
export const CONTACT_PHONE_MAX_LENGTH = 30
const PHONE_DIGITS_MIN = 7
const PHONE_DIGITS_MAX = 15
// أرقام دولية/محلية مع رموز تنسيق شائعة فقط
const PHONE_PATTERN = /^[+0-9()\s-]+$/

export const contactEditSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(1, VALIDATION.required)
    .max(CONTACT_NAME_MAX_LENGTH, VALIDATION.maxLength),
  phoneNumber: z
    .string()
    .trim()
    .min(1, VALIDATION.required)
    .max(CONTACT_PHONE_MAX_LENGTH, VALIDATION.maxLength)
    .refine((value) => {
      const digits = value.replace(/\D/g, '')
      return (
        PHONE_PATTERN.test(value) &&
        digits.length >= PHONE_DIGITS_MIN &&
        digits.length <= PHONE_DIGITS_MAX
      )
    }, VALIDATION.phone),
  tagIds: z.array(z.string()),
})

export type ContactEditFormValues = z.infer<typeof contactEditSchema>
