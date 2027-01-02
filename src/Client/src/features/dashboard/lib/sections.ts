import { DEPARTMENT, type Access } from '@/permissions/access'
import type { DashboardSection } from '../types'

const DEPARTMENTS_WITH_TASKS = [
  DEPARTMENT.sales,
  DEPARTMENT.marketing,
  DEPARTMENT.customerService,
  DEPARTMENT.academic,
]

// Same rules as GetDashboardQueryHandler. One section that is not allowed
// makes the backend reject the whole request, so only ask for these.
export function allowedSections(access: Access): DashboardSection[] {
  const { isAdmin, departments, managerDepartments } = access
  const member = (name: string) => departments.includes(name)
  const manages = (name: string) => managerDepartments.includes(name)
  const sections: DashboardSection[] = []

  if (!isAdmin && !DEPARTMENTS_WITH_TASKS.some(member)) return sections
  sections.push('MyTaskSummary', 'MyWeekTasks', 'MyUpcomingTasks', 'MyTaskDistribution')

  if (isAdmin || member(DEPARTMENT.marketing) || manages(DEPARTMENT.sales)) {
    sections.push('ActiveCampaigns', 'CampaignsOverview')
  }
  if (isAdmin || manages(DEPARTMENT.customerService)) sections.push('CustomerServiceOverview')
  if (isAdmin || manages(DEPARTMENT.sales)) sections.push('SalesOverview')
  if (isAdmin || member(DEPARTMENT.sales) || member(DEPARTMENT.academic)) {
    sections.push('CoursesOverview')
  }
  if (isAdmin) sections.push('TeamTasksOverview')
  return sections
}
