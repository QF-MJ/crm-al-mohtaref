import type { ReactNode } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Activity, ArrowRight, ExternalLink, Info, Megaphone, Pencil } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { PageHeader } from '@/components/common/PageHeader'
import { ErrorState } from '@/components/common/ErrorState'
import { cn } from '@/lib/utils'
import { paths } from '@/app/router/paths'
import { useAccess } from '@/permissions/useAccess'
import { useCampaign } from '../api/campaigns.queries'
import { CampaignStatusBadge } from '../components/CampaignStatusBadge'
import { CampaignStatusSelect } from '../components/CampaignStatusSelect'
import { useBudgetFormatter } from '../lib/useBudgetFormatter'

// يعرض كل ما يعيده GET /api/campaigns/{id} (CampaignDto).
// حقول التصميم غير الموجودة في الباك (تواريخ البداية والنهاية، قسم المراجعة) غير معروضة.
export function CampaignDetailPage() {
  const { t } = useTranslation()
  const { campaignId } = useParams<{ campaignId: string }>()
  const access = useAccess()
  const campaignQuery = useCampaign(campaignId)
  const formatBudget = useBudgetFormatter()

  if (campaignQuery.isLoading) {
    return (
      <section className="space-y-5">
        <PageHeader breadcrumb={t('campaigns.breadcrumb')} title={t('campaigns.detailsTitle')} />
        <div
          className="space-y-3 rounded-2xl border border-slate-200 bg-white p-6"
          aria-busy="true"
        >
          {Array.from({ length: 5 }, (_, index) => (
            <div key={index} className="h-10 animate-pulse rounded-lg bg-slate-100" />
          ))}
        </div>
      </section>
    )
  }

  if (!campaignId || campaignQuery.isError || !campaignQuery.data) {
    return (
      <section className="space-y-5">
        <PageHeader breadcrumb={t('campaigns.breadcrumb')} title={t('campaigns.detailsTitle')} />
        <div className="rounded-2xl border border-slate-200 bg-white">
          <ErrorState
            error={campaignQuery.error ?? { status: 404, message: t('campaigns.notFound') }}
            onRetry={campaignId ? () => void campaignQuery.refetch() : undefined}
          />
        </div>
        <BackLink />
      </section>
    )
  }

  const campaign = campaignQuery.data
  const title = campaign.title || t('campaigns.untitled')
  const canManage = access.can('campaigns.manage')

  return (
    <section className="space-y-5">
      <PageHeader
        breadcrumb={t('campaigns.breadcrumb')}
        title={title}
        description={t('campaigns.detailsSubtitle')}
        actions={
          <div className="flex flex-wrap items-center gap-3">
            <CampaignStatusBadge status={campaign.status} fallbackLabel={campaign.statusLabel} />
            {canManage && (
              <Link
                to={paths.campaignEdit(campaign.id)}
                className="inline-flex h-9 items-center gap-2 rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground hover:bg-primary/90"
              >
                <Pencil aria-hidden="true" className="size-4" />
                {t('actions.edit')}
              </Link>
            )}
          </div>
        }
      />

      <div className="grid gap-5 lg:grid-cols-[1.4fr_1fr]">
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
          <h2 className="flex items-center gap-2 font-semibold text-slate-900">
            <Info aria-hidden="true" className="size-4 text-slate-400" />
            {t('campaigns.generalInfo')}
          </h2>
          <dl className="mt-4 grid gap-4 sm:grid-cols-2">
            <DetailItem label={t('campaigns.campaignTitle')} value={title} />
            <DetailItem label={t('campaigns.track')} value={campaign.trackName} />
            <DetailItem label={t('campaigns.budget')} value={formatBudget(campaign.budget)} ltr />
            <DetailItem label={t('campaigns.createdBy')} value={campaign.createdByUserFullName} />
            <DetailItem
              label={t('campaigns.url')}
              className="sm:col-span-2"
              value={
                campaign.url ? (
                  <a
                    href={campaign.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    dir="ltr"
                    className="inline-flex max-w-full items-center gap-1.5 text-primary hover:underline"
                  >
                    <span className="truncate">{campaign.url}</span>
                    <ExternalLink aria-hidden="true" className="size-3.5 shrink-0" />
                  </a>
                ) : undefined
              }
            />
            <DetailItem
              label={t('campaigns.description')}
              className="sm:col-span-2"
              value={
                campaign.description ? (
                  <p className="whitespace-pre-line leading-7 text-slate-700" dir="auto">
                    {campaign.description}
                  </p>
                ) : undefined
              }
            />
          </dl>
        </section>

        <div className="space-y-5">
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
            <h2 className="flex items-center gap-2 font-semibold text-slate-900">
              <Activity aria-hidden="true" className="size-4 text-slate-400" />
              {t('campaigns.status')}
            </h2>
            {canManage ? (
              <div className="mt-4 space-y-2">
                <p className="text-xs leading-6 text-slate-500">
                  {t('campaigns.changeStatusHint')}
                </p>
                <CampaignStatusSelect
                  campaignId={campaign.id}
                  campaignTitle={title}
                  status={campaign.status}
                  fallbackLabel={campaign.statusLabel}
                  className="h-9 w-56 text-sm"
                />
              </div>
            ) : (
              <div className="mt-4 space-y-2">
                <CampaignStatusBadge
                  status={campaign.status}
                  fallbackLabel={campaign.statusLabel}
                />
                <p className="text-xs leading-6 text-slate-500">{t('campaigns.statusReadOnly')}</p>
              </div>
            )}
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
            <h2 className="flex items-center gap-2 font-semibold text-slate-900">
              <Megaphone aria-hidden="true" className="size-4 text-slate-400" />
              {t('campaigns.platforms')}
            </h2>
            {campaign.platformsNames.length === 0 ? (
              <p className="mt-4 text-sm text-slate-500">{t('campaigns.noPlatforms')}</p>
            ) : (
              <ul className="mt-4 flex flex-wrap gap-2">
                {campaign.platformsNames.map((name) => (
                  <li key={name}>
                    <Badge variant="info">{name}</Badge>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </div>

      <BackLink />
    </section>
  )
}

function DetailItem({
  label,
  value,
  ltr = false,
  className,
}: {
  label: string
  value?: ReactNode
  ltr?: boolean
  className?: string
}) {
  const empty =
    value === undefined || value === null || (typeof value === 'string' && !value.trim())
  return (
    <div className={cn('min-w-0 space-y-1', className)}>
      <dt className="text-xs text-slate-500">{label}</dt>
      <dd className="text-sm font-medium text-slate-800">
        {/* الأرقام والروابط باتجاه ltr داخل span حتى تبقى محاذاتها مع باقي الحقول */}
        {empty ? '—' : ltr ? <span dir="ltr">{value}</span> : value}
      </dd>
    </div>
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
