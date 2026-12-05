import { z } from 'zod'
import { passwordSchema, VALIDATION } from './user.schema'

// نفس شروط سياسة كلمة المرور في إنشاء المستخدم، مع تطابق التأكيد.
// ملاحظة: الباك يفرض الطول فقط؛ بقية الشروط إرشاد واجهة (بقرار منتج).
export const resetPasswordSchema = z
  .object({
    newPassword: passwordSchema,
    confirmPassword: z.string().min(1, VALIDATION.required),
  })
  .refine((values) => values.newPassword === values.confirmPassword, {
    path: ['confirmPassword'],
    message: VALIDATION.passwordMismatch,
  })

export type ResetPasswordValues = z.infer<typeof resetPasswordSchema>

export interface PasswordRule {
  id: 'length' | 'upper' | 'lower' | 'digit' | 'special'
  labelKey: string
  test: (value: string) => boolean
}

// تُستخدم لعرض قائمة السياسة مباشرة أثناء الكتابة
export const PASSWORD_RULES: PasswordRule[] = [
  {
    id: 'length',
    labelKey: 'users.resetPassword.policy.length',
    test: (value) => value.length >= 8 && value.length <= 100,
  },
  {
    id: 'upper',
    labelKey: 'users.resetPassword.policy.upper',
    test: (value) => /[A-Z]/.test(value),
  },
  {
    id: 'lower',
    labelKey: 'users.resetPassword.policy.lower',
    test: (value) => /[a-z]/.test(value),
  },
  {
    id: 'digit',
    labelKey: 'users.resetPassword.policy.digit',
    test: (value) => /[0-9]/.test(value),
  },
  {
    id: 'special',
    labelKey: 'users.resetPassword.policy.special',
    test: (value) => /[^a-zA-Z0-9]/.test(value),
  },
]
