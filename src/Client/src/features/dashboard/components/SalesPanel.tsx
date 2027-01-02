import { useTranslation } from 'react-i18next'
import { paths } from '@/app/router/paths'
import { useNumberFormat } from '../lib/useNumberFormat'
import type { SalesOverview } from '../types'
import { BarList } from './BarList'
import { Figures } from './Figures'
import { Panel, PanelSkeleton, ViewAllLink } from './Panel'

export function SalesPanel({ data }: { data?: SalesOverview }) {
  const { t } = useTranslation()
  const { number, percent } = useNumberFormat()

  return (
    <Panel title={t('dashboard.sales.title')} action={<ViewAllLink to={paths.clients} />}>
      {!data ? (
        <PanelSkeleton />
      ) : (
        <>
          <Figures
            items={[
              { label: t('dashboard.sales.contacts'), value: number(data.contactsCount) },
              {
                label: t('dashboard.sales.students'),
                value: number(data.studentsCount),
                hint: t('dashboard.sales.enrolledShare', {
                  value: number(data.enrolledStudentsCount),
                  percent: percent(data.enrolledStudentsPercentage),
                }),
              },
              { label: t('dashboard.sales.enrollments'), value: number(data.enrollmentsCount) },
              {
                label: t('dashboard.sales.payments'),
                value: number(data.paymentsCount),
                hint: t('dashboard.sales.average', { value: number(data.averagePaymentAmount) }),
              },
            ]}
          />
          <div className="grid gap-x-10 gap-y-6 p-5 @md:grid-cols-2">
            <BarList
              title={t('dashboard.sales.amounts')}
              items={[
                {
                  key: 'expected',
                  label: t('dashboard.sales.expected'),
                  value: data.expectedAmount,
                },
                { key: 'paid', label: t('dashboard.sales.paid'), value: data.totalPaidAmount },
                {
                  key: 'outstanding',
                  label: t('dashboard.sales.outstanding'),
                  value: data.outstandingAmount,
                },
              ]}
            />
            <BarList
              title={t('dashboard.sales.byPayment')}
              items={data.enrollmentsByPaymentStatus.map(({ key, count }) => ({
                key,
                label: t(`customerStatus.payment.${key}`, { defaultValue: key }),
                value: count,
              }))}
            />
          </div>
        </>
      )}
    </Panel>
  )
}
