import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { paths } from '@/app/router/paths'
import { cn } from '@/lib/utils'
import { useNumberFormat } from '../lib/useNumberFormat'
import type { TeamTasksOverview } from '../types'
import { Figures } from './Figures'
import { Panel, PanelSkeleton, ViewAllLink } from './Panel'

export function TeamTasksPanel({ data }: { data?: TeamTasksOverview }) {
  const { t } = useTranslation()
  const { number } = useNumberFormat()

  return (
    <Panel title={t('dashboard.team.title')} action={<ViewAllLink to={paths.tasks} />}>
      {!data ? (
        <PanelSkeleton />
      ) : (
        <>
          <Figures
            items={[
              { label: t('dashboard.team.employees'), value: number(data.activeEmployeesCount) },
              { label: t('dashboard.team.open'), value: number(data.openCount) },
              {
                label: t('dashboard.team.overdue'),
                value: number(data.overdueCount),
                alert: data.overdueCount > 0,
              },
              {
                label: t('dashboard.completedLastWeek'),
                value: number(data.completedLastWeekCount),
              },
            ]}
          />
          {data.employees.length > 0 && (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[30rem] text-sm">
                <caption className="px-5 pt-4 text-start text-xs font-semibold text-muted-foreground">
                  {t('dashboard.team.mostOverdue')}
                </caption>
                <thead>
                  <tr className="border-b border-border text-xs text-muted-foreground">
                    <th scope="col" className="px-5 py-2 text-start font-medium">
                      {t('dashboard.team.employee')}
                    </th>
                    <th scope="col" className="px-5 py-2 text-end font-medium">
                      {t('dashboard.team.open')}
                    </th>
                    <th scope="col" className="px-5 py-2 text-end font-medium">
                      {t('dashboard.team.overdue')}
                    </th>
                    <th scope="col" className="px-5 py-2 text-end font-medium">
                      {t('dashboard.completedLastWeek')}
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border tabular-nums">
                  {data.employees.map((employee) => (
                    <tr key={employee.userId}>
                      <th scope="row" className="px-5 py-2.5 text-start font-semibold">
                        <Link
                          to={paths.user(employee.userId)}
                          viewTransition
                          className="text-foreground hover:text-primary hover:underline"
                        >
                          {employee.fullName}
                        </Link>
                      </th>
                      <td className="px-5 py-2.5 text-end">{number(employee.openCount)}</td>
                      <td
                        className={cn(
                          'px-5 py-2.5 text-end',
                          employee.overdueCount > 0 && 'font-semibold text-rose-600',
                        )}
                      >
                        {number(employee.overdueCount)}
                      </td>
                      <td className="px-5 py-2.5 text-end">
                        {number(employee.completedLastWeekCount)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}
    </Panel>
  )
}
