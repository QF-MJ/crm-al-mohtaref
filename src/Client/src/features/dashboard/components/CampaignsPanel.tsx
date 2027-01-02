import { useTranslation } from 'react-i18next'
import { paths } from '@/app/router/paths'
import { useAccess } from '@/permissions/useAccess'
import { useNumberFormat } from '../lib/useNumberFormat'
import type { CampaignsOverview } from '../types'
import { BarList } from './BarList'
import { Figures } from './Figures'
import { Panel, PanelSkeleton, ViewAllLink } from './Panel'

export function CampaignsPanel({ data }: { data?: CampaignsOverview }) {
  const { t } = useTranslation()
  const access = useAccess()
  const { number, percent } = useNumberFormat()

  return (
    <Panel
      title={t('dashboard.campaigns.title')}
      action={access.can('campaigns.view') && <ViewAllLink to={paths.campaigns} />}
    >
      {!data ? (
        <PanelSkeleton />
      ) : (
        <>
          <Figures
            items={[
              { label: t('dashboard.campaigns.count'), value: number(data.campaignsCount) },
              { label: t('dashboard.budget'), value: number(data.totalBudget) },
              {
                label: t('dashboard.campaigns.leads'),
                value: number(data.leadsCount),
                hint: t('dashboard.campaigns.converted', {
                  value: number(data.convertedLeadsCount),
                  percent: percent(data.conversionPercentage),
                }),
              },
              { label: t('dashboard.campaigns.costPerLead'), value: number(data.costPerLead) },
            ]}
          />
          <div className="grid gap-x-10 gap-y-6 p-5 @md:grid-cols-2">
            <BarList
              title={t('dashboard.campaigns.leadsByStatus')}
              items={data.leadsByStatus.map(({ key, count }) => ({
                key,
                label: t(`customerStatus.lead.${key}`, { defaultValue: key }),
                value: count,
              }))}
            />
            <div className="space-y-6">
              <BarList
                title={t('dashboard.campaigns.leadsByContact')}
                items={data.leadsByContactStatus.map(({ key, count }) => ({
                  key,
                  label: t(`customerStatus.contact.${key}`, { defaultValue: key }),
                  value: count,
                }))}
              />
              <BarList
                title={t('dashboard.campaigns.leadsByPlatform')}
                items={data.leadsByPlatform.map((item) => ({
                  key: item.platform,
                  label: item.platform,
                  value: item.leadsCount,
                  hint: t('dashboard.campaigns.conversion', {
                    percent: percent(item.conversionPercentage),
                  }),
                }))}
              />
              <BarList
                title={t('dashboard.campaigns.byStatus')}
                items={data.campaignsByStatus.map(({ key, count }) => ({
                  key,
                  label: t(`campaigns.statuses.${key}`, { defaultValue: key }),
                  value: count,
                }))}
              />
            </div>
          </div>
        </>
      )}
    </Panel>
  )
}
