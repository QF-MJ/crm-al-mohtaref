import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Megaphone } from 'lucide-react'
import { EmptyState } from '@/components/common/EmptyState'
import { paths } from '@/app/router/paths'
import { useAccess } from '@/permissions/useAccess'
import { useNumberFormat } from '../lib/useNumberFormat'
import type { ActiveCampaigns, DashboardCampaign } from '../types'
import { ListSkeleton, Panel, ViewAllLink } from './Panel'

export function ActiveCampaignsPanel({ data }: { data?: ActiveCampaigns }) {
  const { t } = useTranslation()
  const canOpen = useAccess().can('campaigns.view')
  const { number } = useNumberFormat()

  return (
    <Panel
      title={t('dashboard.runningCampaigns')}
      meta={
        data && data.count > 0
          ? t('dashboard.totalBudget', { value: number(data.totalBudget) })
          : undefined
      }
      action={canOpen && <ViewAllLink to={paths.campaigns} />}
    >
      {!data ? (
        <ListSkeleton rows={3} />
      ) : data.items.length === 0 ? (
        <EmptyState
          icon={Megaphone}
          title={t('dashboard.noCampaigns')}
          description={t('dashboard.noCampaignsHint')}
        />
      ) : (
        <>
          <ul className="divide-y divide-border">
            {data.items.map((campaign) => (
              <li key={campaign.id}>
                {canOpen ? (
                  <Link
                    to={paths.campaign(campaign.id)}
                    viewTransition
                    className="ws-row-link flex items-center gap-3 px-5 py-3"
                  >
                    <CampaignRow campaign={campaign} />
                  </Link>
                ) : (
                  <div className="flex items-center gap-3 px-5 py-3">
                    <CampaignRow campaign={campaign} />
                  </div>
                )}
              </li>
            ))}
          </ul>
          {data.count > data.items.length && (
            <p className="border-t border-border px-5 py-2.5 text-xs text-muted-foreground">
              {t('dashboard.campaignsShown', { shown: data.items.length, count: data.count })}
            </p>
          )}
        </>
      )}
    </Panel>
  )
}

function CampaignRow({ campaign }: { campaign: DashboardCampaign }) {
  const { t } = useTranslation()
  const { number, percent } = useNumberFormat()
  return (
    <>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-semibold text-foreground">
          {campaign.title}
        </span>
        <span className="block truncate text-xs text-muted-foreground">{campaign.trackName}</span>
      </span>
      <span className="shrink-0 text-end text-xs tabular-nums">
        <span className="block font-semibold text-foreground">
          {t('dashboard.campaignLeads', { value: number(campaign.leadsCount) })}
        </span>
        <span className="block text-muted-foreground">
          {t('dashboard.campaigns.conversion', {
            percent: percent(campaign.conversionPercentage),
          })}
        </span>
      </span>
    </>
  )
}
