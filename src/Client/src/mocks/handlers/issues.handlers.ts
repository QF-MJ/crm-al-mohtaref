import { http, HttpResponse, delay } from 'msw'
import { env } from '@/lib/env'
import {
  ISSUE_STATUSES,
  issueStatusArabicName,
  type IssueDetailsDto,
  type IssueListItemDto,
  type IssueRequest,
  type IssueStatus,
  type IssuesPageDto,
} from '@/features/issues'
import { mockSessionAccount, type MockAccount } from './auth.handlers'

// محاكاة مطابقة للباك الفعلي (IssuesController في فرع feature/issue/main):
// - GET /issues يعيد { page, issues }؛ الموظف يجب أن يفلتر بمعرّفه (مسند إليه أو منشئ) وإلا 403
// - الترتيب بموعد نهاية المهمة المرتبطة تنازلياً، والمشاكل بلا مهمة في الآخر
// - POST ينشئ مشكلة "مفتوحة" بلا مهمة؛ PUT للمنشئ أو المدير؛ PATCH للحالة والملاحظة + المسند إليه
// - الإغلاق فقط بعد "تم الحل" ومع ملاحظة حل؛ الملاحظة فقط في حالة "تم الحل"
// البيانات في الذاكرة فقط (تعود لحالتها الأولى بعد إعادة التحميل).

const guid = (suffix: number) => `00000000-0000-0000-0000-${String(suffix).padStart(12, '0')}`
const PAGE_SIZE = 20
const CUSTOMER_SERVICE = 'خدمة العملاء'

// نفس معرّفات الحسابات في auth.handlers: guid(1) مدير النظام، guid(5) مدير خدمة العملاء
const PEOPLE = [
  { id: guid(1), name: 'مدير النظام' },
  { id: guid(5), name: 'مدير خدمة العملاء' },
]

interface MockIssue {
  id: string
  title: string
  description: string | null
  resolutionNote: string | null
  status: IssueStatus
  createdByUserId: string
  task: { id: string; title: string; assignedToUserId: string; endTime: string } | null
}

const TITLES = [
  'طلب توضيح المسار التعليمي',
  'استفسار حول تفاصيل الاشتراك',
  'تحديث بيانات جهة التواصل',
  'تأخر رابط الحصة',
  'طلب تغيير موعد الحصص',
  'مشكلة في الدفع الإلكتروني',
]

// 24 مشكلة لتجربة الصفحة الثانية؛ الثلث بلا مهمة (غير مسندة)
const issues: MockIssue[] = Array.from({ length: 24 }, (_, index) => {
  const status = ISSUE_STATUSES[index % ISSUE_STATUSES.length]
  const hasTask = index % 3 !== 2
  const owner = PEOPLE[index % PEOPLE.length]
  const assignee = PEOPLE[(index + 1) % PEOPLE.length]
  const day = String((index % 27) + 1).padStart(2, '0')
  return {
    id: guid(1500 + index),
    title: `${TITLES[index % TITLES.length]} ${index + 1}`,
    description: index % 4 === 0 ? null : 'تطلب الأسرة توضيح نقطة البداية المناسبة.',
    resolutionNote:
      status === 'Resolved' || status === 'Closed' ? 'تم التواصل مع العميل وحل المشكلة.' : null,
    status,
    createdByUserId: owner.id,
    task: hasTask
      ? {
          id: guid(1600 + index),
          title: `متابعة: ${TITLES[index % TITLES.length]}`,
          assignedToUserId: assignee.id,
          endTime: `2026-12-${day}T17:00:00`,
        }
      : null,
  }
})

const json = (status: number, message: string) => HttpResponse.json({ status, message }, { status })
const notFound = (id: unknown) => json(404, `المشكلة بالمعرف "${String(id)}" غير موجودة`)

const nameOf = (userId?: string) => PEOPLE.find((person) => person.id === userId)?.name ?? null

const isManager = (account: MockAccount) =>
  account.permissions.some(
    (pair) =>
      pair.roleName === 'مدير' &&
      (pair.departmentName === 'الإدارة' || pair.departmentName === CUSTOMER_SERVICE),
  )

const canWork = (account: MockAccount, issue: MockIssue) =>
  isManager(account) ||
  issue.createdByUserId === account.userId ||
  issue.task?.assignedToUserId === account.userId

const toListItem = (issue: MockIssue): IssueListItemDto => ({
  id: issue.id,
  title: issue.title,
  statusName: issueStatusArabicName(issue.status),
  endTime: issue.task?.endTime ?? null,
  assignedToUserFullName: nameOf(issue.task?.assignedToUserId),
})

const toDetails = (issue: MockIssue): IssueDetailsDto => ({
  id: issue.id,
  title: issue.title,
  description: issue.description,
  resolutionNote: issue.resolutionNote,
  statusName: issueStatusArabicName(issue.status),
  taskId: issue.task?.id ?? null,
  taskTitle: issue.task?.title ?? null,
  createdByUserId: issue.createdByUserId,
  createdByUserName: nameOf(issue.createdByUserId),
  assignedToUserId: issue.task?.assignedToUserId ?? null,
  assignedToUserName: nameOf(issue.task?.assignedToUserId),
})

// CreateIssueCommandValidator / UpdateIssueCommandValidator
function validateBody(body: IssueRequest | null) {
  if (!body?.title?.trim()) return json(400, 'عنوان المشكلة مطلوب')
  if (body.title.length > 200) return json(400, 'عنوان المشكلة يجب ألا يتجاوز 200 حرف')
  if ((body.description ?? '').length > 2000)
    return json(400, 'وصف المشكلة يجب ألا يتجاوز 2000 حرف')
  return null
}

export const issuesHandlers = [
  http.get(`${env.apiUrl}/issues`, async ({ request }) => {
    await delay(200)
    const account = mockSessionAccount(request)
    if (!account) return json(401, 'غير مصرح')
    const params = new URL(request.url).searchParams
    const pageNumber = Math.max(1, Number(params.get('pageNumber')) || 1)
    const title = params.get('title')?.trim()
    const status = params.get('status')
    const assignedTo = params.get('assignedToUserId')
    const createdBy = params.get('createdByUserId')
    const start = params.get('startTime')
    const end = params.get('endTime')

    const ownFilter = assignedTo === account.userId || createdBy === account.userId
    if (!isManager(account) && !ownFilter) return json(403, 'لا تملك صلاحيات عرض هذه المشاكل')

    const filtered = issues
      .filter(
        (issue) =>
          (!createdBy || issue.createdByUserId === createdBy) &&
          (!assignedTo || issue.task?.assignedToUserId === assignedTo) &&
          (!status || issue.status === status) &&
          (!title || issue.title.includes(title)) &&
          // المهمة الوهمية تبدأ وتنتهي في نفس اليوم
          (!start || (issue.task !== null && issue.task.endTime >= start)) &&
          (!end || (issue.task !== null && issue.task.endTime <= end)),
      )
      .sort((a, b) => (b.task?.endTime ?? '').localeCompare(a.task?.endTime ?? ''))

    const slice = filtered.slice((pageNumber - 1) * PAGE_SIZE, pageNumber * PAGE_SIZE + 1)
    const body: IssuesPageDto = {
      page: { pageNumber, hasNextPage: slice.length > PAGE_SIZE },
      issues: slice.slice(0, PAGE_SIZE).map(toListItem),
    }
    return HttpResponse.json(body)
  }),

  http.post(`${env.apiUrl}/issues`, async ({ request }) => {
    await delay(250)
    const account = mockSessionAccount(request)
    if (!account) return json(401, 'غير مصرح')
    const body = (await request.json().catch(() => null)) as IssueRequest | null
    const error = validateBody(body)
    if (error || !body) return error ?? json(400, 'عنوان المشكلة مطلوب')
    const issue: MockIssue = {
      id: crypto.randomUUID(),
      title: body.title.trim(),
      description: body.description?.trim() || null,
      resolutionNote: null,
      status: 'Open',
      createdByUserId: account.userId,
      task: null,
    }
    issues.push(issue)
    return HttpResponse.json(issue.id, { status: 201 })
  }),

  http.get(`${env.apiUrl}/issues/:issueId`, async ({ params, request }) => {
    await delay(150)
    const account = mockSessionAccount(request)
    if (!account) return json(401, 'غير مصرح')
    const issue = issues.find((item) => item.id === params.issueId)
    if (!issue) return notFound(params.issueId)
    if (!canWork(account, issue)) return json(403, 'لا تملك صلاحيات عرض هذه المشكلة')
    return HttpResponse.json(toDetails(issue))
  }),

  http.put(`${env.apiUrl}/issues/:issueId`, async ({ params, request }) => {
    await delay(250)
    const account = mockSessionAccount(request)
    if (!account) return json(401, 'غير مصرح')
    const issue = issues.find((item) => item.id === params.issueId)
    if (!issue) return notFound(params.issueId)
    if (!isManager(account) && issue.createdByUserId !== account.userId) {
      return json(403, 'تعديل هذه المشكلة متاح لمنشئها أو لمدير قسم خدمة العملاء فقط')
    }
    const body = (await request.json().catch(() => null)) as IssueRequest | null
    const error = validateBody(body)
    if (error || !body) return error ?? json(400, 'عنوان المشكلة مطلوب')
    issue.title = body.title.trim()
    issue.description = body.description?.trim() || null
    return new HttpResponse(null, { status: 204 })
  }),

  http.patch(`${env.apiUrl}/issues/:issueId/status`, async ({ params, request }) => {
    await delay(250)
    const account = mockSessionAccount(request)
    if (!account) return json(401, 'غير مصرح')
    const issue = issues.find((item) => item.id === params.issueId)
    if (!issue) return notFound(params.issueId)
    if (!canWork(account, issue)) {
      return json(
        403,
        'تعديل حالة هذه المشكلة متاح لمنشئها أو للمسندة إليه أو لمدير قسم خدمة العملاء فقط',
      )
    }
    const body = (await request.json().catch(() => null)) as { status?: IssueStatus } | null
    const next = body?.status
    if (!next || !ISSUE_STATUSES.includes(next)) return json(400, 'حالة المشكلة غير صالحة')
    if (next === 'Closed') {
      if (issue.status !== 'Resolved') return json(400, 'لا يمكن إغلاق المشكلة قبل حلها')
      if (!issue.resolutionNote?.trim()) {
        return json(400, 'يجب إضافة ملاحظة الحل قبل إغلاق المشكلة')
      }
    }
    issue.status = next
    return new HttpResponse(null, { status: 204 })
  }),

  http.patch(`${env.apiUrl}/issues/:issueId/resolution-note`, async ({ params, request }) => {
    await delay(250)
    const account = mockSessionAccount(request)
    if (!account) return json(401, 'غير مصرح')
    const issue = issues.find((item) => item.id === params.issueId)
    if (!issue) return notFound(params.issueId)
    if (!canWork(account, issue)) {
      return json(403, 'تعديل هذه المشكلة متاح لمنشئها أو لمدير قسم خدمة العملاء فقط')
    }
    if (issue.status !== 'Resolved') {
      return json(400, 'لا يمكن إضافة أو تعديل ملاحظة الحل إلا بعد حل المشكلة')
    }
    const body = (await request.json().catch(() => null)) as { resolutionNote?: string | null }
    const note = body?.resolutionNote ?? null
    if (note && note.length > 2000) return json(400, 'ملاحظة الحل يجب ألا تتجاوز 2000 حرف')
    issue.resolutionNote = note?.trim() || null
    return new HttpResponse(null, { status: 204 })
  }),
]
