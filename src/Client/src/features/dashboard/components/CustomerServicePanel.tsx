import { useTranslation } from 'react-i18next'
import { paths } from '@/app/router/paths'
import { useNumberFormat } from '../lib/useNumberFormat'
import type { CustomerServiceOverview } from '../types'
import { BarList } from './BarList'
import { Figures } from './Figures'
import { Panel, PanelSkeleton, ViewAllLink } from './Panel'

export function CustomerServicePanel({ data }: { data?: CustomerServiceOverview }) {
  const { t } = useTranslation()
  const { number, percent } = useNumberFormat()

  return (
    <Panel
      title={t('dashboard.service.title')}
      meta={t('dashboard.openAndLastWeek')}
      action={<ViewAllLink to={paths.issues} />}
    >
      {!data ? (
        <PanelSkeleton />
      ) : (
        <>
          <Figures
            items={[
              { label: t('dashboard.service.issues'), value: number(data.issuesCount) },
              {
                label: t('dashboard.service.open'),
                value: number(data.openIssuesCount),
                hint: percent(data.openIssuesPercentage),
              },
              {
                label: t('dashboard.service.solved'),
                value: number(data.resolvedIssuesCount + data.closedIssuesCount),
                hint: percent(data.resolvedIssuesPercentage),
              },
              {
                label: t('dashboard.service.escalated'),
                value: number(
                  data.customerServiceManagerEscalationsCount + data.administrationEscalationsCount,
                ),
                hint: percent(data.escalatedIssuesPercentage),
              },
            ]}
          />
          <div className="grid gap-x-10 gap-y-6 p-5 @md:grid-cols-2">
            <BarList
              title={t('dashboard.service.byType')}
              items={data.byType.map(({ key, count }) => ({
                key,
                label: t(`issues.types.${key}`, { defaultValue: key }),
                value: count,
              }))}
            />
            <div className="space-y-6">
              <BarList
                title={t('dashboard.service.byStatus')}
                items={[
                  { key: 'Open', label: t('issues.statuses.Open'), value: data.openIssuesCount },
                  {
                    key: 'InProgress',
                    label: t('issues.statuses.InProgress'),
                    value: data.inProgressIssuesCount,
                  },
                  {
                    key: 'Resolved',
                    label: t('issues.statuses.Resolved'),
                    value: data.resolvedIssuesCount,
                  },
                  {
                    key: 'Closed',
                    label: t('issues.statuses.Closed'),
                    value: data.closedIssuesCount,
                  },
                ]}
              />
              <BarList
                title={t('dashboard.service.escalations')}
                items={[
                  {
                    key: 'CustomerServiceManager',
                    label: t('issues.escalation.levels.CustomerServiceManager'),
                    value: data.customerServiceManagerEscalationsCount,
                  },
                  {
                    key: 'Administration',
                    label: t('issues.escalation.levels.Administration'),
                    value: data.administrationEscalationsCount,
                  },
                ]}
              />
            </div>
          </div>
        </>
      )}
    </Panel>
  )
}
