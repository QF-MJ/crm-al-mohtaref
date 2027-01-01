import { useEffect, type ReactNode } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useTranslation } from 'react-i18next'
import { AlertCircle } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select } from '@/components/ui/select'
import { cn } from '@/lib/utils'
import type { LookupItem } from '@/features/lookups'
import { COURSE_DAYS } from '../lib/days'
import { COURSE_NAME_MAX, courseFormSchema, type CourseFormValues } from '../schemas/course.schema'

/** فورم الكورس المشترك بين الإنشاء (POST) والتعديل (PUT): نفس الحقول ونفس التحقق */
export function CourseForm({
  defaultValues,
  campaigns,
  tracks,
  isPending,
  errorMessage,
  submitLabel,
  onSubmit,
  onCancel,
}: {
  defaultValues: CourseFormValues
  campaigns: LookupItem[]
  tracks: LookupItem[]
  isPending: boolean
  errorMessage?: string
  submitLabel: string
  onSubmit: (values: CourseFormValues) => void
  onCancel: () => void
}) {
  const { t } = useTranslation()
  const {
    register,
    handleSubmit,
    reset,
    control,
    formState: { errors },
  } = useForm<CourseFormValues>({
    resolver: zodResolver(courseFormSchema),
    defaultValues,
    mode: 'onSubmit',
  })

  useEffect(() => {
    reset(defaultValues)
  }, [defaultValues, reset])

  const lookupOptions = (items: LookupItem[], placeholder: string) => [
    { value: '', label: placeholder, disabled: true },
    ...items.map((item) => ({ value: String(item.id), label: item.name })),
  ]

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      noValidate
      className="space-y-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7"
    >
      {errorMessage && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
        >
          <AlertCircle aria-hidden="true" className="mt-0.5 size-[18px] shrink-0" />
          <p className="leading-6">{errorMessage}</p>
        </div>
      )}

      <FormSection title={t('courses.sections.basic')}>
        <Field
          label={t('courses.name')}
          htmlFor="course-name"
          error={errors.name?.message}
          className="sm:col-span-2"
        >
          <Input id="course-name" dir="auto" maxLength={COURSE_NAME_MAX} {...register('name')} />
        </Field>

        <Field
          label={t('courses.campaign')}
          htmlFor="course-campaign"
          error={errors.campaignId?.message}
          hint={t('courses.campaignHint')}
        >
          <Controller
            name="campaignId"
            control={control}
            render={({ field }) => (
              <Select
                id="course-campaign"
                ref={field.ref}
                onBlur={field.onBlur}
                value={field.value}
                onValueChange={field.onChange}
                options={lookupOptions(campaigns, t('courses.chooseCampaign'))}
              />
            )}
          />
        </Field>

        <Field label={t('courses.track')} htmlFor="course-track" error={errors.trackId?.message}>
          <Controller
            name="trackId"
            control={control}
            render={({ field }) => (
              <Select
                id="course-track"
                ref={field.ref}
                onBlur={field.onBlur}
                value={field.value}
                onValueChange={field.onChange}
                options={lookupOptions(tracks, t('courses.chooseTrack'))}
              />
            )}
          />
        </Field>
      </FormSection>

      <FormSection title={t('courses.sections.schedule')}>
        <Field
          label={t('courses.startTime')}
          htmlFor="course-start"
          error={errors.startTime?.message}
        >
          <Input id="course-start" type="datetime-local" dir="ltr" {...register('startTime')} />
        </Field>

        <Field label={t('courses.endTime')} htmlFor="course-end" error={errors.endTime?.message}>
          <Input id="course-end" type="datetime-local" dir="ltr" {...register('endTime')} />
        </Field>

        <fieldset className="space-y-2 sm:col-span-2">
          <legend className="text-sm font-medium">{t('courses.days')}</legend>
          <Controller
            name="days"
            control={control}
            render={({ field }) => (
              <div className="flex flex-wrap gap-2" id="course-days">
                {COURSE_DAYS.map((day) => {
                  const checked = field.value.includes(day.key)
                  return (
                    <label
                      key={day.key}
                      className={cn(
                        'flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-2 text-sm',
                        checked
                          ? 'border-primary/40 bg-teal-50 text-slate-900'
                          : 'border-slate-200 text-slate-600 hover:bg-slate-50',
                      )}
                    >
                      <input
                        type="checkbox"
                        name="days"
                        value={day.key}
                        className="size-4 accent-teal-700"
                        checked={checked}
                        onChange={(event) =>
                          field.onChange(
                            event.target.checked
                              ? [...field.value, day.key]
                              : field.value.filter((value) => value !== day.key),
                          )
                        }
                      />
                      {t(`courses.dayNames.${day.key}`)}
                    </label>
                  )
                })}
              </div>
            )}
          />
          <FieldError message={errors.days?.message} />
        </fieldset>
      </FormSection>

      <FormSection title={t('courses.sections.enrollment')}>
        <Field
          label={t('courses.fees')}
          htmlFor="course-fees"
          error={errors.fees?.message}
          hint={t('courses.feesHint')}
        >
          <Input id="course-fees" dir="ltr" inputMode="decimal" {...register('fees')} />
        </Field>

        <Field
          label={t('courses.maxCapacity')}
          htmlFor="course-capacity"
          error={errors.maxCapacity?.message}
        >
          <Input id="course-capacity" dir="ltr" inputMode="numeric" {...register('maxCapacity')} />
        </Field>

        <Field
          label={t('courses.whatsappGroupLink')}
          htmlFor="course-whatsapp"
          error={errors.whatsappGroupLink?.message}
          hint={t('courses.whatsappHint')}
          className="sm:col-span-2"
        >
          <Input
            id="course-whatsapp"
            dir="ltr"
            inputMode="url"
            placeholder="https://chat.whatsapp.com/..."
            {...register('whatsappGroupLink')}
          />
        </Field>
      </FormSection>

      <div className="flex flex-wrap gap-2 border-t border-slate-100 pt-5">
        <Button type="submit" disabled={isPending}>
          {isPending ? t('courses.saving') : submitLabel}
        </Button>
        <Button type="button" variant="outline" onClick={onCancel} disabled={isPending}>
          {t('actions.cancel')}
        </Button>
      </div>
    </form>
  )
}

function FormSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="space-y-4">
      <h2 className="text-sm font-semibold text-slate-900">{title}</h2>
      <div className="grid gap-5 sm:grid-cols-2">{children}</div>
    </section>
  )
}

function Field({
  label,
  htmlFor,
  error,
  hint,
  className,
  children,
}: {
  label: string
  htmlFor: string
  error?: string
  hint?: string
  className?: string
  children: ReactNode
}) {
  return (
    <div className={cn('space-y-1.5', className)}>
      <Label htmlFor={htmlFor}>{label}</Label>
      {children}
      {hint && !error && <p className="text-xs text-slate-400">{hint}</p>}
      <FieldError message={error} />
    </div>
  )
}

function FieldError({ message }: { message?: string }) {
  const { t } = useTranslation()
  if (!message) return null
  return (
    <p role="alert" className="text-sm text-destructive">
      {t(message)}
    </p>
  )
}

/** هيكل التحميل لصفحتي الإنشاء والتعديل */
export function CourseFormSkeleton() {
  return (
    <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-6" aria-busy="true">
      {Array.from({ length: 7 }, (_, index) => (
        <div key={index} className="h-10 animate-pulse rounded-lg bg-slate-100" />
      ))}
    </div>
  )
}
