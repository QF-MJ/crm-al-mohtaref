import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { AlertCircle, ArrowRight } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select } from '@/components/ui/select'
import { PageHeader } from '@/components/common/PageHeader'
import { ErrorState } from '@/components/common/ErrorState'
import { paths } from '@/app/router/paths'
import { describeApiError } from '@/api/errors'
import { cn } from '@/lib/utils'
import { useCampaignLookups, type LookupItem } from '@/features/lookups'
import { useCampaign, useUpdateCampaign } from '../api/campaigns.queries'
import { campaignFormSchema, type CampaignFormValues } from '../schemas/campaign.schema'
import { CAMPAIGN_STATUSES, type CampaignDetails } from '../types'

// PUT /api/campaigns/{id} يستبدل كل الحقول، لذلك نعبّئ الفورم من GET /api/campaigns/{id}
// (trackId و status و platforms أضيفت للـ CampaignDto لهذا الغرض).
function toFormValues(campaign: CampaignDetails, tracks: LookupItem[]): CampaignFormValues {
  // احتياط لنسخة باك قديمة لا ترسل trackId: نطابق اسم المسار مع قائمة المسارات
  const trackId =
    campaign.trackId || String(tracks.find((track) => track.name === campaign.trackName)?.id ?? '')
  return {
    title: campaign.title,
    description: campaign.description,
    status: campaign.status ?? 'New',
    trackId,
    url: campaign.url,
    budget: campaign.budget === null ? '' : String(campaign.budget),
    platformIds: campaign.platforms.map((platform) => platform.id),
  }
}

export function CampaignEditPage() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const { campaignId = '' } = useParams<{ campaignId: string }>()
  const campaignQuery = useCampaign(campaignId)
  const lookupsQuery = useCampaignLookups()
  const updateMutation = useUpdateCampaign(campaignId)
  const [errorMessage, setErrorMessage] = useState('')

  const tracks = useMemo(() => lookupsQuery.data?.tracks ?? [], [lookupsQuery.data?.tracks])
  const platforms = useMemo(
    () => lookupsQuery.data?.platforms ?? [],
    [lookupsQuery.data?.platforms],
  )
  const defaultValues = useMemo(
    () => (campaignQuery.data ? toFormValues(campaignQuery.data, tracks) : undefined),
    [campaignQuery.data, tracks],
  )

  const header = (
    <PageHeader
      breadcrumb={t('campaigns.breadcrumb')}
      title={t('campaigns.editTitle')}
      description={campaignQuery.data?.title || t('campaigns.editSubtitle')}
    />
  )

  if (campaignQuery.isLoading || lookupsQuery.isLoading) {
    return (
      <section className="space-y-5">
        {header}
        <div
          className="space-y-3 rounded-2xl border border-slate-200 bg-white p-6"
          aria-busy="true"
        >
          {Array.from({ length: 6 }, (_, index) => (
            <div key={index} className="h-10 animate-pulse rounded-lg bg-slate-100" />
          ))}
        </div>
      </section>
    )
  }

  if (campaignQuery.isError || lookupsQuery.isError || !defaultValues) {
    const error = campaignQuery.error ?? lookupsQuery.error
    return (
      <section className="space-y-5">
        {header}
        <div className="rounded-2xl border border-slate-200 bg-white">
          <ErrorState
            error={error ?? { status: 404, message: t('campaigns.notFound') }}
            onRetry={() => {
              void campaignQuery.refetch()
              void lookupsQuery.refetch()
            }}
          />
        </div>
        <BackLink campaignId={campaignId} />
      </section>
    )
  }

  const submit = (values: CampaignFormValues) => {
    setErrorMessage('')
    updateMutation.mutate(
      {
        title: values.title,
        description: values.description,
        status: values.status,
        trackId: values.trackId,
        url: values.url,
        budget: Number(values.budget),
        platformIds: values.platformIds,
      },
      {
        onSuccess: () => {
          toast.success(t('campaigns.updateSuccess'))
          navigate(paths.campaign(campaignId))
        },
        onError: (error) => {
          setErrorMessage(describeApiError(error, t, 'campaigns.updateFailed'))
          toast.error(t('campaigns.updateFailed'))
        },
      },
    )
  }

  return (
    <section className="space-y-5">
      {header}
      <CampaignForm
        defaultValues={defaultValues}
        tracks={tracks}
        platforms={platforms}
        isPending={updateMutation.isPending}
        errorMessage={errorMessage}
        onSubmit={submit}
        onCancel={() => navigate(paths.campaign(campaignId))}
      />
    </section>
  )
}

function CampaignForm({
  defaultValues,
  tracks,
  platforms,
  isPending,
  errorMessage,
  onSubmit,
  onCancel,
}: {
  defaultValues: CampaignFormValues
  tracks: LookupItem[]
  platforms: LookupItem[]
  isPending: boolean
  errorMessage?: string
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
          <Input id="url" dir="ltr" type="url" placeholder="https://" {...register('url')} />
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
            maxLength={1000}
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
          {isPending ? t('campaigns.saving') : t('actions.save')}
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

function BackLink({ campaignId }: { campaignId: string }) {
  const { t } = useTranslation()
  return (
    <Link
      to={campaignId ? paths.campaign(campaignId) : paths.campaigns}
      className="inline-flex items-center gap-2 text-sm font-medium text-primary hover:underline"
    >
      <ArrowRight aria-hidden="true" className="size-4" />
      {t('campaigns.backToList')}
    </Link>
  )
}
