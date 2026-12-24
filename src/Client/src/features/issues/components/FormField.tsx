import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { AlertCircle } from 'lucide-react'
import { Label } from '@/components/ui/label'

/** حقل فورم: عنوان + المحتوى + تلميح أو رسالة خطأ (مفتاح ترجمة) */
export function Field({
  label,
  htmlFor,
  error,
  errorValues,
  hint,
  children,
}: {
  label: string
  htmlFor: string
  error?: string
  /** قيم الاستبدال في رسالة الخطأ، مثل { max: 200 } */
  errorValues?: Record<string, unknown>
  hint?: string
  children: ReactNode
}) {
  const { t } = useTranslation()
  return (
    <div className="space-y-1.5">
      <Label htmlFor={htmlFor}>{label}</Label>
      {children}
      {hint && !error && <p className="text-xs leading-5 text-muted-foreground">{hint}</p>}
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {t(error, errorValues)}
        </p>
      )}
    </div>
  )
}

/** رسالة خطأ الخادم أعلى الفورم */
export function FormError({ message }: { message?: string }) {
  if (!message) return null
  return (
    <div
      role="alert"
      className="flex items-start gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
    >
      <AlertCircle aria-hidden="true" className="mt-0.5 size-[18px] shrink-0" />
      <p className="leading-6">{message}</p>
    </div>
  )
}
