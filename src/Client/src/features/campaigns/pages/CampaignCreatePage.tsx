import { useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { ArrowRight } from 'lucide-react'
import { PageHeader } from '@/components/common/PageHeader'
import { ErrorState } from '@/components/common/ErrorState'
import { paths } from '@/app/router/paths'
import { describeApiError } from '@/api/errors'
import { useCampaignLookups } from '@/features/lookups'
import { useCreateCampaign } from '../api/campaigns.queries'
import { CampaignForm, CampaignFormSkeleton } from '../components/CampaignForm'
import { emptyCampaignFormValues, type CampaignFormValues } from '../schemas/campaign.schema'

// POST /api/campaigns: نفس فورم التعديل بدون الحالة (الباك يبدأ كل حملة بـ New)
export function CampaignCreatePage() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const lookupsQuery = useCampaignLookups()
  const createMutation = useCreateCampaign()
  const [errorMessage, setErrorMessage] = useState('')

  const tracks = useMemo(() => lookupsQuery.data?.tracks ?? [], [lookupsQuery.data?.tracks])
  const platforms = useMemo(
    () => lookupsQuery.data?.platforms ?? [],
    [lookupsQuery.data?.platforms],
  )

  const header = (
    <PageHeader
      breadcrumb={t('campaigns.breadcrumb')}
      title={t('campaigns.createTitle')}
      description={t('campaigns.createSubtitle')}
    />
  )

  if (lookupsQuery.isLoading) {
    return (
      <section className="space-y-5">
        {header}
        <CampaignFormSkeleton />
      </section>
    )
  }

  if (lookupsQuery.isError) {
    return (
      <section className="space-y-5">
        {header}
        <div className="rounded-2xl border border-slate-200 bg-white">
          <ErrorState error={lookupsQuery.error} onRetry={() => void lookupsQuery.refetch()} />
        </div>
        <BackLink />
      </section>
    )
  }

  const submit = (values: CampaignFormValues) => {
    setErrorMessage('')
    createMutation.mutate(
      {
        title: values.title,
        description: values.description,
        trackId: values.trackId,
        url: values.url,
        budget: Number(values.budget),
        platformIds: values.platformIds,
      },
      {
        onSuccess: (campaignId) => {
          toast.success(t('campaigns.createSuccess'))
          navigate(campaignId ? paths.campaign(campaignId) : paths.campaigns)
        },
        onError: (error) => {
          setErrorMessage(describeApiError(error, t, 'campaigns.createFailed'))
          toast.error(t('campaigns.createFailed'))
        },
      },
    )
  }

  return (
    <section className="space-y-5">
      {header}
      <CampaignForm
        defaultValues={emptyCampaignFormValues}
        tracks={tracks}
        platforms={platforms}
        isPending={createMutation.isPending}
        errorMessage={errorMessage}
        showStatus={false}
        submitLabel={t('campaigns.create')}
        onSubmit={submit}
        onCancel={() => navigate(paths.campaigns)}
      />
    </section>
  )
}

function BackLink() {
  const { t } = useTranslation()
  return (
    <Link
      to={paths.campaigns}
      className="inline-flex items-center gap-2 text-sm font-medium text-primary hover:underline"
    >
      <ArrowRight aria-hidden="true" className="size-4" />
      {t('campaigns.backToList')}
    </Link>
  )
}
