import { useEffect, type ReactNode } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useTranslation } from 'react-i18next'
import { AlertCircle, FileText, Info, UserRound } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { LockedField, LockedSection } from './Locked'
import {
  ISSUE_TEXT_MAX,
  ISSUE_TITLE_MAX,
  issueFormSchema,
  type IssueFormValues,
} from '../schemas/issue.schema'

/**
 * فورم المشكلة المشترك بين الإنشاء (POST) والتعديل (PUT): العنوان والوصف فقط كما في الباك.
 * باقي عناصر التصميم (النوع، الأولوية، جهة التواصل، الطالب) مقفلة حتى يدعمها الباك.
 * الحالة لا تُعدّل هنا: لها بطاقة خاصة في صفحة التفاصيل (PATCH .../status).
 */
export function IssueForm({
  defaultValues,
  isPending,
  errorMessage,
  submitLabel,
  onSubmit,
  onCancel,
}: {
  defaultValues: IssueFormValues
  isPending: boolean
  errorMessage?: string
  submitLabel: string
  onSubmit: (values: IssueFormValues) => void
  onCancel: () => void
}) {
  const { t } = useTranslation()
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<IssueFormValues>({
    resolver: zodResolver(issueFormSchema),
    defaultValues,
    mode: 'onSubmit',
  })

  useEffect(() => {
    reset(defaultValues)
  }, [defaultValues, reset])

  return (
    <div className="grid items-start gap-5 lg:grid-cols-[1.6fr_1fr]">
      <form
        onSubmit={handleSubmit(onSubmit)}
        noValidate
        className="space-y-5 rounded-2xl border border-border bg-card p-5 shadow-sm sm:p-7"
      >
        <div>
          <h2 className="flex items-center gap-2 font-semibold text-foreground">
            <FileText aria-hidden="true" className="size-4 text-muted-foreground" />
            {t('issues.form.section')}
          </h2>
          <p className="mt-1 text-xs text-muted-foreground">{t('issues.form.sectionHint')}</p>
        </div>

        {errorMessage && (
          <div
            role="alert"
            className="flex items-start gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
          >
            <AlertCircle aria-hidden="true" className="mt-0.5 size-[18px] shrink-0" />
            <p className="leading-6">{errorMessage}</p>
          </div>
        )}

        <Field label={t('issues.issueTitle')} htmlFor="title" error={errors.title?.message}>
          <Input
            id="title"
            dir="auto"
            maxLength={ISSUE_TITLE_MAX}
            placeholder={t('issues.form.titlePlaceholder')}
            {...register('title')}
          />
        </Field>

        <Field
          label={t('issues.description')}
          htmlFor="description"
          error={errors.description?.message}
          hint={t('issues.form.descriptionHint')}
        >
          <Textarea
            id="description"
            dir="auto"
            rows={5}
            maxLength={ISSUE_TEXT_MAX}
            placeholder={t('issues.form.descriptionPlaceholder')}
            {...register('description')}
          />
        </Field>

        <div className="grid gap-5 sm:grid-cols-2">
          <LockedField label={t('issues.type')} placeholder={t('issues.form.choose')} />
          <LockedField label={t('issues.priority')} placeholder={t('issues.form.choose')} />
        </div>

        <div className="flex flex-wrap gap-2 border-t border-border pt-5">
          <Button type="submit" disabled={isPending}>
            {isPending ? t('issues.saving') : submitLabel}
          </Button>
          <Button type="button" variant="outline" onClick={onCancel} disabled={isPending}>
            {t('actions.cancel')}
          </Button>
        </div>
      </form>

      <div className="space-y-5">
        <LockedSection
          icon={UserRound}
          title={t('issues.contact.title')}
          description={t('issues.contact.lockedHint')}
        >
          <div className="space-y-3">
            <div className="h-16 rounded-xl border border-border bg-muted/40" />
            <p className="text-xs text-muted-foreground">{t('issues.contact.student')}</p>
            <div className="h-9 rounded-lg border border-border bg-muted/40" />
          </div>
        </LockedSection>

        <section className="rounded-2xl border border-border bg-card p-5 shadow-sm sm:p-6">
          <h2 className="flex items-center gap-2 font-semibold text-foreground">
            <Info aria-hidden="true" className="size-4 text-muted-foreground" />
            {t('issues.form.notesTitle')}
          </h2>
          <ul className="mt-3 list-disc space-y-1.5 ps-5 text-xs leading-6 text-muted-foreground">
            <li>{t('issues.form.noteStatus')}</li>
            <li>{t('issues.form.noteAssign')}</li>
            <li>{t('issues.form.noteClose')}</li>
          </ul>
        </section>
      </div>
    </div>
  )
}

function Field({
  label,
  htmlFor,
  error,
  hint,
  children,
}: {
  label: string
  htmlFor: string
  error?: string
  hint?: string
  children: ReactNode
}) {
  const { t } = useTranslation()
  return (
    <div className="space-y-1.5">
      <Label htmlFor={htmlFor}>{label}</Label>
      {children}
      {hint && !error && <p className="text-xs text-muted-foreground">{hint}</p>}
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {t(error)}
        </p>
      )}
    </div>
  )
}

/** هيكل التحميل لصفحة التعديل */
export function IssueFormSkeleton() {
  return (
    <div className="space-y-3 rounded-2xl border border-border bg-card p-6" aria-busy="true">
      {Array.from({ length: 5 }, (_, index) => (
        <div key={index} className="h-10 animate-pulse rounded-lg bg-muted" />
      ))}
    </div>
  )
}
