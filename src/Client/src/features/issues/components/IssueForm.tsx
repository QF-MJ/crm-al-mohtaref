import { useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useTranslation } from 'react-i18next'
import { FileText, Tags } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Field, FormError } from './FormField'
import {
  ISSUE_TEXT_MAX,
  ISSUE_TITLE_MAX,
  issueEditSchema,
  type IssueEditValues,
} from '../schemas/issue.schema'

/**
 * فورم تعديل المشكلة (PUT): العنوان والوصف فقط كما في الباك.
 * النوع لا يتغير بعد الإنشاء فيظهر للقراءة فقط، والحالة والتصعيد لهما بطاقات في صفحة التفاصيل.
 */
export function IssueForm({
  defaultValues,
  typeLabel,
  isPending,
  errorMessage,
  onSubmit,
  onCancel,
}: {
  defaultValues: IssueEditValues
  typeLabel: string
  isPending: boolean
  errorMessage?: string
  onSubmit: (values: IssueEditValues) => void
  onCancel: () => void
}) {
  const { t } = useTranslation()
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<IssueEditValues>({
    resolver: zodResolver(issueEditSchema),
    defaultValues,
    mode: 'onSubmit',
  })

  useEffect(() => {
    reset(defaultValues)
  }, [defaultValues, reset])

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      noValidate
      className="max-w-3xl space-y-5 rounded-2xl border border-border bg-card p-5 shadow-sm sm:p-7"
    >
      <div>
        <h2 className="flex items-center gap-2 font-semibold text-foreground">
          <FileText aria-hidden="true" className="size-4 text-muted-foreground" />
          {t('issues.form.section')}
        </h2>
        <p className="mt-1 text-xs text-muted-foreground">{t('issues.form.editHint')}</p>
      </div>

      <FormError message={errorMessage} />

      <Field
        label={t('issues.issueTitle')}
        htmlFor="title"
        error={errors.title?.message}
        errorValues={{ max: ISSUE_TITLE_MAX }}
      >
        <Input
          id="title"
          dir="auto"
          maxLength={ISSUE_TITLE_MAX}
          placeholder={t('issues.form.titlePlaceholder')}
          {...register('title')}
        />
      </Field>

      <div className="space-y-1.5">
        <p className="text-sm font-medium text-foreground">{t('issues.type')}</p>
        <p className="flex h-9 items-center gap-2 rounded-lg border border-border bg-muted/40 px-3 text-sm text-foreground/80">
          <Tags aria-hidden="true" className="size-4 text-muted-foreground" />
          {typeLabel || '—'}
        </p>
        <p className="text-xs text-muted-foreground">{t('issues.form.typeLocked')}</p>
      </div>

      <Field
        label={t('issues.description')}
        htmlFor="description"
        error={errors.description?.message}
        errorValues={{ max: ISSUE_TEXT_MAX }}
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

      <div className="flex flex-wrap gap-2 border-t border-border pt-5">
        <Button type="submit" disabled={isPending}>
          {isPending ? t('issues.saving') : t('actions.save')}
        </Button>
        <Button type="button" variant="outline" onClick={onCancel} disabled={isPending}>
          {t('actions.cancel')}
        </Button>
      </div>
    </form>
  )
}

/** هيكل التحميل لصفحة التعديل */
export function IssueFormSkeleton() {
  return (
    <div
      className="max-w-3xl space-y-3 rounded-2xl border border-border bg-card p-6"
      aria-busy="true"
    >
      {Array.from({ length: 5 }, (_, index) => (
        <div key={index} className="h-10 animate-pulse rounded-lg bg-muted" />
      ))}
    </div>
  )
}
