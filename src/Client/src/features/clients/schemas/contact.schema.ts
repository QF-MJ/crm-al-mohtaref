import { z } from 'zod'
import type { UpdateContactInput } from '../types'

// رسائل التحقق مفاتيح ترجمة (لا نصوص عربية داخل المكونات) — انظر i18n/validation.*
const VALIDATION = {
  required: 'validation.required',
  maxLength: 'validation.maxLength',
  phone: 'validation.phone',
  tooManyTags: 'contacts.edit.tooManyTags',
} as const

// الحدود مطابقة لـ UpdateContactCommandValidator في الباك
export const CONTACT_NAME_MAX_LENGTH = 200
export const CONTACT_TAGS_MAX = 50
// الحقل يقبل رموز تنسيق (مسافات، شرطات، أقواس) ثم تُحذف قبل الإرسال،
// لذلك حد الإدخال أوسع من حد الباك (20) الذي يُطبّق على الرقم بعد التنظيف.
export const CONTACT_PHONE_MAX_LENGTH = 30
const BACKEND_PHONE_PATTERN = /^\+?[0-9]{7,15}$/
const PHONE_FORMATTING = /[\s().-]/g

/** يحذف رموز التنسيق ليصبح الرقم بالصيغة التي يقبلها الباك: +?[0-9]{7,15} */
export function normalizePhone(value: string) {
  return value.trim().replace(PHONE_FORMATTING, '')
}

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
    .refine((value) => BACKEND_PHONE_PATTERN.test(normalizePhone(value)), VALIDATION.phone),
  tagIds: z.array(z.string().min(1)).max(CONTACT_TAGS_MAX, VALIDATION.tooManyTags),
})

export type ContactEditFormValues = z.infer<typeof contactEditSchema>

/** جسم PUT /api/contacts/{contactId}: الاسم مقصوص، الهاتف منظّف، والوسوم بلا تكرار */
export function toUpdateContactInput(values: ContactEditFormValues): UpdateContactInput {
  return {
    fullName: values.fullName.trim(),
    phoneNumber: normalizePhone(values.phoneNumber),
    tagIds: [...new Set(values.tagIds)],
  }
}
