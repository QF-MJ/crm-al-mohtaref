import type { CampaignStatus } from '@/features/campaigns'
import type { IssueType } from '@/features/issues'
import type { TaskStatusValue } from '@/features/tasks'
import type {
  ContactStatusValue,
  LeadStatusValue,
  PaymentStatusValue,
} from '@/lib/customerStatuses'

// Mirrors DashboardSection in the backend
export type DashboardSection =
  | 'MyTaskSummary'
  | 'MyWeekTasks'
  | 'MyUpcomingTasks'
  | 'MyTaskDistribution'
  | 'ActiveCampaigns'
  | 'CustomerServiceOverview'
  | 'SalesOverview'
  | 'CampaignsOverview'
  | 'CoursesOverview'
  | 'TeamTasksOverview'

export interface KeyCount<TKey extends string = string> {
  key: TKey
  count: number
}

export interface MyTaskSummary {
  assignedCount: number
  openCount: number
  overdueCount: number
  dueTodayCount: number
  completedLastWeekCount: number
  openByType: KeyCount[]
}

export interface MyWeekTasks {
  totalCount: number
  days: { date: string; count: number }[]
}

export interface DashboardTask {
  id: string
  title: string
  /** Arabic names, as in GET /tasks */
  type: string
  status: string
  endTime: string
}

export interface MyTaskDistribution {
  totalCount: number
  pendingCount: number
  inProgressCount: number
  onHoldCount: number
  completedCount: number
  cancelledCount: number
  completedPercentage: number
}

export interface DashboardCampaign {
  id: string
  title: string
  trackName: string
  budget: number | null
  leadsCount: number
  convertedCount: number
  conversionPercentage: number
}

export interface ActiveCampaigns {
  count: number
  totalBudget: number
  items: DashboardCampaign[]
}

export interface CustomerServiceOverview {
  issuesCount: number
  openIssuesCount: number
  inProgressIssuesCount: number
  resolvedIssuesCount: number
  closedIssuesCount: number
  resolvedIssuesPercentage: number
  openIssuesPercentage: number
  customerServiceManagerEscalationsCount: number
  administrationEscalationsCount: number
  escalatedIssuesPercentage: number
  byType: KeyCount<IssueType>[]
}

export interface SalesOverview {
  contactsCount: number
  studentsCount: number
  enrolledStudentsCount: number
  enrolledStudentsPercentage: number
  enrollmentsCount: number
  enrollmentsByPaymentStatus: KeyCount<PaymentStatusValue>[]
  paymentsCount: number
  totalPaidAmount: number
  averagePaymentAmount: number
  expectedAmount: number
  outstandingAmount: number
}

export interface CampaignsOverview {
  campaignsCount: number
  campaignsByStatus: KeyCount<CampaignStatus>[]
  totalBudget: number
  leadsCount: number
  convertedLeadsCount: number
  conversionPercentage: number
  costPerLead: number
  leadsByStatus: KeyCount<LeadStatusValue>[]
  leadsByContactStatus: KeyCount<ContactStatusValue>[]
  leadsByPlatform: {
    platform: string
    leadsCount: number
    convertedCount: number
    conversionPercentage: number
  }[]
}

export interface CoursesOverview {
  runningCount: number
  upcomingCount: number
  finishedCount: number
  capacity: number
  enrolledCount: number
  availableSeats: number
  occupancyPercentage: number
  items: {
    id: string
    name: string
    startTime: string
    endTime: string
    enrolledCount: number
    maxCapacity: number
    occupancyPercentage: number
  }[]
}

export interface TeamTasksOverview {
  activeEmployeesCount: number
  openCount: number
  overdueCount: number
  completedLastWeekCount: number
  employees: {
    userId: string
    fullName: string
    openCount: number
    overdueCount: number
    completedLastWeekCount: number
  }[]
}

// Sections that were not requested are left out of the response
export interface DashboardDto {
  myTaskSummary?: MyTaskSummary
  myWeekTasks?: MyWeekTasks
  myUpcomingTasks?: DashboardTask[]
  myTaskDistribution?: MyTaskDistribution
  activeCampaigns?: ActiveCampaigns
  customerServiceOverview?: CustomerServiceOverview
  salesOverview?: SalesOverview
  campaignsOverview?: CampaignsOverview
  coursesOverview?: CoursesOverview
  teamTasksOverview?: TeamTasksOverview
}

export type DistributionCountKey = Exclude<
  keyof MyTaskDistribution,
  'totalCount' | 'completedPercentage'
>

export const DISTRIBUTION_KEYS: Record<TaskStatusValue, DistributionCountKey> = {
  Pending: 'pendingCount',
  InProgress: 'inProgressCount',
  OnHold: 'onHoldCount',
  Completed: 'completedCount',
  Cancelled: 'cancelledCount',
}
