import { useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { ArrowRight } from 'lucide-react'
import { PageHeader } from '@/components/common/PageHeader'
import { ErrorState } from '@/components/common/ErrorState'
import { paths } from '@/app/router/paths'
import { describeApiError } from '@/api/errors'
import { useCampaignLookups, type LookupItem } from '@/features/lookups'
import { useCampaign, useUpdateCampaign } from '../api/campaigns.queries'
import { CampaignForm, CampaignFormSkeleton } from '../components/CampaignForm'
import type { CampaignFormValues } from '../schemas/campaign.schema'
import type { CampaignDetails } from '../types'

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
        <CampaignFormSkeleton />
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
        showStatus
        submitLabel={t('actions.save')}
        onSubmit={submit}
        onCancel={() => navigate(paths.campaign(campaignId))}
      />
    </section>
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
