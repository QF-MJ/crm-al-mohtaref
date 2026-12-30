import { z } from 'zod'

// رسائل التحقق مفاتيح ترجمة (لا نصوص عربية داخل المكونات) — انظر i18n/validation.*
const VALIDATION = {
  required: 'validation.required',
  maxLength: 'validation.maxLength',
} as const

// نفس قواعد CreateNoteCommandValidator في الباك
export const NOTE_MAX_LENGTH = 2000

export const noteSchema = z.object({
  text: z.string().trim().min(1, VALIDATION.required).max(NOTE_MAX_LENGTH, VALIDATION.maxLength),
  // NoteSource: User = ملاحظة الموظف، Contact = كلام العميل نفسه
  source: z.enum(['User', 'Contact']),
})

export type NoteFormValues = z.infer<typeof noteSchema>

export const NOTE_DEFAULTS: NoteFormValues = {
  text: '',
  source: 'User',
}
