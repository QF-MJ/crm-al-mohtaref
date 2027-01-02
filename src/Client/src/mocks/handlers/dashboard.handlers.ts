import { http, HttpResponse, delay } from 'msw'
import { env } from '@/lib/env'
import { allowedSections, type DashboardDto, type DashboardSection } from '@/features/dashboard'
import { buildAccess } from '@/permissions/access'
import { mockAccounts, mockSessionAccount } from './auth.handlers'

// GET /dashboard: fixed numbers with the real access rules. One section that is
// not allowed, or another user's id, rejects the whole request with 403.

const guid = (suffix: number) => `00000000-0000-0000-0000-${String(suffix).padStart(12, '0')}`
const pad = (value: number) => String(value).padStart(2, '0')

function dayFromToday(offset: number) {
  const date = new Date()
  date.setDate(date.getDate() + offset)
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

const counts = <TKey extends string>(values: Record<TKey, number>) =>
  (Object.entries(values) as [TKey, number][]).map(([key, count]) => ({ key, count }))

const WEEK = [1, 2, 0, 3, 1, 0, 1]

const buildData = (): Required<DashboardDto> => ({
  myTaskSummary: {
    assignedCount: 15,
    openCount: 10,
    overdueCount: 2,
    dueTodayCount: 1,
    completedLastWeekCount: 4,
    openByType: counts({ Normal: 4, Issue: 1, Campaign: 0, Contact: 3, Payment: 2, SubTask: 0 }),
  },
  myWeekTasks: {
    totalCount: WEEK.reduce((sum, value) => sum + value, 0),
    days: WEEK.map((count, index) => ({ date: dayFromToday(index), count })),
  },
  myUpcomingTasks: [
    ['متابعة عملاء حملة البرمجة', 'تواصل', 'قيد التنفيذ', 0],
    ['تحصيل الدفعة الثانية', 'دفع', 'قيد الانتظار', 1],
    ['تحديث ملفات العملاء', 'مهمة عادية', 'معلقة', 1],
    ['التواصل مع المهتمين الجدد', 'تواصل', 'قيد الانتظار', 3],
    ['تجهيز تقرير الأسبوع', 'مهمة عادية', 'قيد الانتظار', 4],
  ].map(([title, type, status, days], index) => ({
    id: guid(8800 + index),
    title: String(title),
    type: String(type),
    status: String(status),
    endTime: `${dayFromToday(Number(days))}T00:00:00`,
  })),
  myTaskDistribution: {
    totalCount: 15,
    pendingCount: 5,
    inProgressCount: 3,
    onHoldCount: 2,
    completedCount: 4,
    cancelledCount: 1,
    completedPercentage: 26.67,
  },
  activeCampaigns: {
    count: 2,
    totalBudget: 2400.5,
    items: [
      {
        id: guid(902),
        title: 'برمجة_2026_03_03',
        trackName: 'البرمجة للأطفال',
        budget: 1600.5,
        leadsCount: 64,
        convertedCount: 12,
        conversionPercentage: 18.75,
      },
      {
        id: guid(909),
        title: 'انجليزي_2026_10_10',
        trackName: 'اللغة الإنجليزية للأطفال',
        budget: 800,
        leadsCount: 31,
        convertedCount: 4,
        conversionPercentage: 12.9,
      },
    ],
  },
  customerServiceOverview: {
    issuesCount: 20,
    openIssuesCount: 7,
    inProgressIssuesCount: 6,
    resolvedIssuesCount: 4,
    closedIssuesCount: 3,
    resolvedIssuesPercentage: 35,
    openIssuesPercentage: 35,
    customerServiceManagerEscalationsCount: 3,
    administrationEscalationsCount: 1,
    escalatedIssuesPercentage: 20,
    byType: counts({
      Course: 4,
      Group: 2,
      Instructor: 1,
      Session: 3,
      Subscription: 2,
      Payment: 5,
      Student: 3,
    }),
  },
  salesOverview: {
    contactsCount: 128,
    studentsCount: 164,
    enrolledStudentsCount: 52,
    enrolledStudentsPercentage: 31.71,
    enrollmentsCount: 58,
    enrollmentsByPaymentStatus: counts({
      Unpaid: 9,
      PartiallyPaid: 14,
      PendingRemainingPayment: 6,
      Paid: 29,
    }),
    paymentsCount: 71,
    totalPaidAmount: 10650,
    averagePaymentAmount: 150,
    expectedAmount: 14500,
    outstandingAmount: 3850,
  },
  campaignsOverview: {
    campaignsCount: 26,
    campaignsByStatus: counts({
      New: 4,
      Approved: 4,
      InProgress: 2,
      Completed: 8,
      NeedsModification: 3,
      Cancelled: 3,
      Rejected: 2,
    }),
    totalBudget: 17469.72,
    leadsCount: 210,
    convertedLeadsCount: 38,
    conversionPercentage: 18.1,
    costPerLead: 83.19,
    leadsByStatus: counts({
      New: 46,
      Interested: 38,
      ThinkingTime: 21,
      Negotiating: 17,
      TrialTaken: 14,
      Declined: 19,
      Confirmed: 22,
      Assigned: 16,
      WrongNumber: 8,
      NextCourse: 5,
      WhatsAppDetails: 4,
    }),
    leadsByContactStatus: counts({
      None: 46,
      NoAnswer: 39,
      Contacted: 88,
      CallLater: 15,
      Contacting: 22,
    }),
    leadsByPlatform: [
      { platform: 'Facebook', leadsCount: 138, convertedCount: 27, conversionPercentage: 19.57 },
      { platform: 'Instagram', leadsCount: 72, convertedCount: 11, conversionPercentage: 15.28 },
    ],
  },
  coursesOverview: {
    runningCount: 2,
    upcomingCount: 1,
    finishedCount: 9,
    capacity: 45,
    enrolledCount: 31,
    availableSeats: 14,
    occupancyPercentage: 68.89,
    items: [
      { name: 'سكراتش للمبتدئين', from: -20, to: 25, enrolledCount: 14, maxCapacity: 15 },
      { name: 'بايثون - المستوى الأول', from: -8, to: 40, enrolledCount: 11, maxCapacity: 15 },
      { name: 'محادثة إنجليزية', from: 9, to: 60, enrolledCount: 6, maxCapacity: 15 },
    ].map(({ from, to, ...course }, index) => ({
      ...course,
      id: guid(8900 + index),
      startTime: `${dayFromToday(from)}T17:00:00`,
      endTime: dayFromToday(to),
      occupancyPercentage: Math.round((course.enrolledCount / course.maxCapacity) * 10000) / 100,
    })),
  },
  teamTasksOverview: {
    activeEmployeesCount: 6,
    openCount: 41,
    overdueCount: 9,
    completedLastWeekCount: 17,
    employees: mockAccounts()
      .slice(1, 6)
      .map(({ userId, fullName }, index) => ({
        userId,
        fullName,
        openCount: 11 - index,
        overdueCount: Math.max(0, 4 - index),
        completedLastWeekCount: 2 + index,
      })),
  },
})

const keyOf = (section: DashboardSection) =>
  (section.charAt(0).toLowerCase() + section.slice(1)) as keyof DashboardDto

export const dashboardHandlers = [
  http.get(`${env.apiUrl}/dashboard`, async ({ request }) => {
    await delay(300)
    const url = new URL(request.url)
    const account = mockSessionAccount(request)
    const requested = url.searchParams.getAll('sections') as DashboardSection[]
    if (requested.length === 0) {
      return HttpResponse.json({ message: 'يجب تحديد قسم واحد على الأقل' }, { status: 400 })
    }

    const allowed = allowedSections(buildAccess(account?.permissions ?? []))
    const ownRequest = account?.userId === url.searchParams.get('userId')
    if (!ownRequest || requested.some((section) => !allowed.includes(section))) {
      return HttpResponse.json(
        { message: 'ليس لديك صلاحية للوصول إلى أحد الأقسام المطلوبة' },
        { status: 403 },
      )
    }

    const data = buildData()
    return HttpResponse.json(
      Object.fromEntries(requested.map((section) => [keyOf(section), data[keyOf(section)]])),
    )
  }),
]
