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
import {
  CAMPAIGN_DESCRIPTION_MAX,
  campaignFormSchema,
  type CampaignFormValues,
} from '../schemas/campaign.schema'
import { CAMPAIGN_STATUSES } from '../types'

/** فورم الحملة المشترك بين الإنشاء (POST) والتعديل (PUT). */
export function CampaignForm({
  defaultValues,
  tracks,
  platforms,
  isPending,
  errorMessage,
  showStatus,
  submitLabel,
  onSubmit,
  onCancel,
}: {
  defaultValues: CampaignFormValues
  tracks: LookupItem[]
  platforms: LookupItem[]
  isPending: boolean
  errorMessage?: string
  /** حقل الحالة يظهر في التعديل فقط */
  showStatus: boolean
  submitLabel: string
  onSubmit: (values: CampaignFormValues) => void
  onCancel: () => void
}) {
  const { t } = useTranslation()
  const {
    register,
    handleSubmit,
    reset,
    control,
    formState: { errors },
  } = useForm<CampaignFormValues>({
    resolver: zodResolver(campaignFormSchema),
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
      className="space-y-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7"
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

      <div className="grid gap-5 sm:grid-cols-2">
        <Field label={t('campaigns.campaignTitle')} htmlFor="title" error={errors.title?.message}>
          <Input id="title" dir="auto" maxLength={200} {...register('title')} />
        </Field>

        {showStatus && (
          <Field label={t('campaigns.status')} htmlFor="status" error={errors.status?.message}>
            <Controller
              name="status"
              control={control}
              render={({ field }) => (
                <Select
                  id="status"
                  ref={field.ref}
                  onBlur={field.onBlur}
                  value={field.value}
                  onValueChange={field.onChange}
                  options={CAMPAIGN_STATUSES.map((status) => ({
                    value: status,
                    label: t(`campaigns.statuses.${status}`),
                  }))}
                />
              )}
            />
          </Field>
        )}

        <Field label={t('campaigns.track')} htmlFor="trackId" error={errors.trackId?.message}>
          <Controller
            name="trackId"
            control={control}
            render={({ field }) => (
              <Select
                id="trackId"
                ref={field.ref}
                onBlur={field.onBlur}
                value={field.value}
                onValueChange={field.onChange}
                options={[
                  { value: '', label: t('campaigns.chooseTrack'), disabled: true },
                  ...tracks.map((track) => ({ value: String(track.id), label: track.name })),
                ]}
              />
            )}
          />
        </Field>

        <Field
          label={t('campaigns.budget')}
          htmlFor="budget"
          error={errors.budget?.message}
          hint={t('campaigns.budgetHint')}
        >
          <Input id="budget" dir="ltr" inputMode="decimal" {...register('budget')} />
        </Field>

        <Field
          label={t('campaigns.url')}
          htmlFor="url"
          error={errors.url?.message}
          className="sm:col-span-2"
        >
          <Input
            id="url"
            dir="ltr"
            type="url"
            maxLength={500}
            placeholder="https://"
            {...register('url')}
          />
        </Field>

        <Field
          label={t('campaigns.description')}
          htmlFor="description"
          error={errors.description?.message}
          className="sm:col-span-2"
        >
          <textarea
            id="description"
            dir="auto"
            rows={4}
            maxLength={CAMPAIGN_DESCRIPTION_MAX}
            className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 shadow-xs outline-none placeholder:text-slate-400 focus-visible:border-primary focus-visible:ring-3 focus-visible:ring-primary/20"
            {...register('description')}
          />
        </Field>
      </div>

      <fieldset className="space-y-3">
        <legend className="text-sm font-medium">{t('campaigns.platforms')}</legend>
        <p className="text-xs text-slate-400">{t('campaigns.platformsHint')}</p>
        <Controller
          name="platformIds"
          control={control}
          render={({ field }) => (
            <div className="grid max-h-64 gap-2 overflow-y-auto rounded-xl border border-slate-200 p-3 sm:grid-cols-2 lg:grid-cols-3">
              {platforms.map((platform) => {
                const id = String(platform.id)
                const checked = field.value.includes(id)
                return (
                  <label
                    key={id}
                    className={cn(
                      'flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-2 text-sm',
                      checked
                        ? 'border-primary/40 bg-teal-50 text-slate-900'
                        : 'border-slate-200 text-slate-600 hover:bg-slate-50',
                    )}
                  >
                    <input
                      type="checkbox"
                      className="size-4 accent-teal-700"
                      checked={checked}
                      onChange={(event) =>
                        field.onChange(
                          event.target.checked
                            ? [...field.value, id]
                            : field.value.filter((value) => value !== id),
                        )
                      }
                    />
                    <span dir="auto" className="truncate">
                      {platform.name}
                    </span>
                  </label>
                )
              })}
            </div>
          )}
        />
        <FieldError message={errors.platformIds?.message} />
      </fieldset>

      <div className="flex flex-wrap gap-2 border-t border-slate-100 pt-5">
        <Button type="submit" disabled={isPending}>
          {isPending ? t('campaigns.saving') : submitLabel}
        </Button>
        <Button type="button" variant="outline" onClick={onCancel} disabled={isPending}>
          {t('actions.cancel')}
        </Button>
      </div>
    </form>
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
export function CampaignFormSkeleton() {
  return (
    <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-6" aria-busy="true">
      {Array.from({ length: 6 }, (_, index) => (
        <div key={index} className="h-10 animate-pulse rounded-lg bg-slate-100" />
      ))}
    </div>
  )
}
