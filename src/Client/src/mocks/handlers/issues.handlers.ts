import { http, HttpResponse, delay } from 'msw'
import { env } from '@/lib/env'
import {
  ESCALATION_LEVELS,
  ISSUE_STATUSES,
  ISSUE_TYPES,
  type CreateIssueRequest,
  type EscalationLevel,
  type IssueDetailsDto,
  type IssueListItemDto,
  type IssueStatus,
  type IssueType,
  type IssuesPageDto,
  type UpdateIssueRequest,
} from '@/features/issues'
import { mockSessionAccount, type MockAccount } from './auth.handlers'

// محاكاة مطابقة للباك الفعلي (IssuesController في فرع feature/issue/main، تحديث 23/12):
// - GET /issues يعيد { page, issues }؛ الموظف يجب أن يفلتر بمعرّفه (مسند إليه أو منشئ) وإلا 403
// - فلاتر: العنوان، الحالة، النوع، التصعيد، اسم جهة الاتصال، مواعيد المهمة
// - الترتيب بموعد نهاية المهمة المرتبطة تنازلياً (كما في IssueRepository)
// - POST ينشئ المشكلة ومهمتها معاً؛ PUT للعنوان والوصف؛ PATCH للحالة والملاحظة والتصعيد
// البيانات في الذاكرة فقط (تعود لحالتها الأولى بعد إعادة التحميل).

const guid = (suffix: number) => `00000000-0000-0000-0000-${String(suffix).padStart(12, '0')}`
const PAGE_SIZE = 20
const CUSTOMER_SERVICE = 'خدمة العملاء'

// نصوص EnumExtensions في الباك، حرفياً
const STATUS_NAMES: Record<IssueStatus, string> = {
  Open: 'مفتوحة',
  InProgress: 'قيد المعالجة',
  Resolved: 'تم الحل',
  Closed: 'مغلقة',
}
const TYPE_NAMES: Record<IssueType, string> = {
  Course: 'دورة',
  Group: 'مجموعة',
  Instructor: 'مدرب',
  Session: 'جلسة',
  Subscription: 'اشتراك',
  Payment: 'دفعة مالية',
  Student: 'طالب',
}
const ESCALATION_NAMES: Record<EscalationLevel, string> = {
  None: 'غير مصعّدة',
  CustomerServiceManager: 'مصعّدة لمدير خدمة العملاء',
  Administration: 'مصعّدة للإدارة',
}

// نفس معرّفات الحسابات في auth.handlers: guid(1) مدير النظام، guid(5) مدير خدمة العملاء
const PEOPLE = [
  { id: guid(1), name: 'مدير النظام' },
  { id: guid(5), name: 'مدير خدمة العملاء' },
]

// أسماء جهات اتصال وهمية لفلتر contactName (المهام الفرعية في الباك)
const CONTACT_NAMES = ['محمد الأحمد', 'سارة الخطيب', 'رامي العلي', 'هبة يوسف']

interface MockIssue {
  id: string
  title: string
  description: string | null
  resolutionNote: string | null
  status: IssueStatus
  type: IssueType
  escalationLevel: EscalationLevel
  createdByUserId: string
  contactNames: string[]
  task: { id: string; title: string; assignedToUserId: string; endTime: string }
}

const TITLES = [
  'طلب توضيح المسار التعليمي',
  'استفسار حول تفاصيل الاشتراك',
  'تحديث بيانات جهة التواصل',
  'تأخر رابط الحصة',
  'طلب تغيير موعد الحصص',
  'مشكلة في الدفع الإلكتروني',
]

// 24 مشكلة لتجربة الصفحة الثانية
const issues: MockIssue[] = Array.from({ length: 24 }, (_, index) => {
  const status = ISSUE_STATUSES[index % ISSUE_STATUSES.length]
  const type = ISSUE_TYPES[index % ISSUE_TYPES.length]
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
    type,
    escalationLevel: ESCALATION_LEVELS[index % ESCALATION_LEVELS.length],
    createdByUserId: owner.id,
    contactNames: type === 'Instructor' ? [] : [CONTACT_NAMES[index % CONTACT_NAMES.length]],
    task: {
      id: guid(1600 + index),
      title: `معالجة مشكلة: ${TITLES[index % TITLES.length]} ${index + 1}`,
      assignedToUserId: assignee.id,
      endTime: `2026-12-${day}T00:00:00`,
    },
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
  issue.task.assignedToUserId === account.userId

const toListItem = (issue: MockIssue): IssueListItemDto => ({
  id: issue.id,
  title: issue.title,
  statusName: STATUS_NAMES[issue.status],
  status: issue.status,
  endTime: issue.task.endTime,
  assignedToUserFullName: nameOf(issue.task.assignedToUserId),
})

const toDetails = (issue: MockIssue): IssueDetailsDto => ({
  id: issue.id,
  title: issue.title,
  description: issue.description,
  resolutionNote: issue.resolutionNote,
  statusName: STATUS_NAMES[issue.status],
  status: issue.status,
  typeName: TYPE_NAMES[issue.type],
  type: issue.type,
  escalationLevelName: ESCALATION_NAMES[issue.escalationLevel],
  escalationLevel: issue.escalationLevel,
  taskId: issue.task.id,
  taskTitle: issue.task.title,
  createdByUserId: issue.createdByUserId,
  createdByUserName: nameOf(issue.createdByUserId),
  assignedToUserId: issue.task.assignedToUserId,
  assignedToUserName: nameOf(issue.task.assignedToUserId),
})

// UpdateIssueCommandValidator
function validateText(body: UpdateIssueRequest | null) {
  if (!body?.title?.trim()) return json(400, 'عنوان المشكلة مطلوب')
  if (body.title.length > 200) return json(400, 'عنوان المشكلة يجب ألا يتجاوز 200 حرف')
  if ((body.description ?? '').length > 2000)
    return json(400, 'وصف المشكلة يجب ألا يتجاوز 2000 حرف')
  return null
}

// CreateIssueCommandValidator + CreateTaskCommandValidator (المهمة المرتبطة)
function validateCreate(body: CreateIssueRequest | null) {
  const textError = validateText(body)
  if (textError || !body) return textError ?? json(400, 'عنوان المشكلة مطلوب')
  if (!ISSUE_TYPES.includes(body.issueType)) return json(400, 'نوع المشكلة غير صالح')
  if (!body.assignedToUserId) return json(400, 'معرف المنفذ مطلوب')
  if (!body.startTime || !body.endTime || body.endTime.slice(0, 10) < body.startTime.slice(0, 10))
    return json(400, 'تاريخ الانتهاء يجب أن يكون أكبر من أو يساوي تاريخ البدء')
  const subTasks = body.subTasks ?? []
  if (body.issueType === 'Instructor' && subTasks.length > 0)
    return json(400, 'مشكلة المدرّس لا ترتبط بعملاء، يجب ألا تحتوي على مهام فرعية')
  if (body.issueType !== 'Instructor' && subTasks.length === 0)
    return json(400, 'يجب تحديد عميل وطالب لهذا النوع من المشاكل')
  if (subTasks.some((subTask) => subTask.studentIds?.length !== 1))
    return json(400, 'في مهمة المشكلة، يجب تحديد طالب واحد فقط لكل جهة اتصال')
  return null
}

function findIssue(id: unknown) {
  return issues.find((item) => item.id === id)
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
    const issueType = params.get('issueType')
    const escalationLevel = params.get('escalationLevel')
    const contactName = params.get('contactName')?.trim()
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
          (!assignedTo || issue.task.assignedToUserId === assignedTo) &&
          (!status || issue.status === status) &&
          (!issueType || issue.type === issueType) &&
          (!escalationLevel || issue.escalationLevel === escalationLevel) &&
          (!contactName || issue.contactNames.some((name) => name.includes(contactName))) &&
          (!title || issue.title.includes(title)) &&
          // المهمة الوهمية تبدأ وتنتهي في نفس اليوم
          (!start || issue.task.endTime >= start) &&
          (!end || issue.task.endTime <= end),
      )
      .sort((a, b) => b.task.endTime.localeCompare(a.task.endTime))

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
    const body = (await request.json().catch(() => null)) as CreateIssueRequest | null
    const error = validateCreate(body)
    if (error || !body) return error ?? json(400, 'عنوان المشكلة مطلوب')
    if (!isManager(account) && body.assignedToUserId !== account.userId) {
      return json(403, `لا تملك صلاحيات إسناد مهام للمستخدم بالمعرف "${body.assignedToUserId}"`)
    }
    const title = body.title.trim()
    const issue: MockIssue = {
      id: crypto.randomUUID(),
      title,
      description: body.description?.trim() || null,
      resolutionNote: null,
      status: 'Open',
      type: body.issueType,
      escalationLevel: 'None',
      createdByUserId: account.userId,
      contactNames: (body.subTasks ?? []).map((_, index) => `${CONTACT_NAMES[0]} ${index + 1}`),
      task: {
        id: crypto.randomUUID(),
        title: `معالجة مشكلة: ${title}`,
        assignedToUserId: body.assignedToUserId,
        endTime: body.endTime,
      },
    }
    issues.push(issue)
    return HttpResponse.json(issue.id, { status: 201 })
  }),

  http.get(`${env.apiUrl}/issues/:issueId`, async ({ params, request }) => {
    await delay(150)
    const account = mockSessionAccount(request)
    if (!account) return json(401, 'غير مصرح')
    const issue = findIssue(params.issueId)
    if (!issue) return notFound(params.issueId)
    if (!canWork(account, issue)) return json(403, 'لا تملك صلاحيات عرض هذه المشكلة')
    return HttpResponse.json(toDetails(issue))
  }),

  http.put(`${env.apiUrl}/issues/:issueId`, async ({ params, request }) => {
    await delay(250)
    const account = mockSessionAccount(request)
    if (!account) return json(401, 'غير مصرح')
    const issue = findIssue(params.issueId)
    if (!issue) return notFound(params.issueId)
    if (!isManager(account) && issue.createdByUserId !== account.userId) {
      return json(403, 'تعديل هذه المشكلة متاح لمنشئها أو لمدير قسم خدمة العملاء فقط')
    }
    const body = (await request.json().catch(() => null)) as UpdateIssueRequest | null
    const error = validateText(body)
    if (error || !body) return error ?? json(400, 'عنوان المشكلة مطلوب')
    issue.title = body.title.trim()
    issue.description = body.description?.trim() || null
    return new HttpResponse(null, { status: 204 })
  }),

  http.patch(`${env.apiUrl}/issues/:issueId/status`, async ({ params, request }) => {
    await delay(250)
    const account = mockSessionAccount(request)
    if (!account) return json(401, 'غير مصرح')
    const issue = findIssue(params.issueId)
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
    const issue = findIssue(params.issueId)
    if (!issue) return notFound(params.issueId)
    if (!canWork(account, issue)) {
      return json(
        403,
        'تعديل ملاحظة حل هذه المشكلة متاح لمنشئها أو للمسندة إليه أو لمدير قسم خدمة العملاء فقط',
      )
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

  http.patch(`${env.apiUrl}/issues/:issueId/escalation-level`, async ({ params, request }) => {
    await delay(250)
    const account = mockSessionAccount(request)
    if (!account) return json(401, 'غير مصرح')
    const issue = findIssue(params.issueId)
    if (!issue) return notFound(params.issueId)
    if (!canWork(account, issue)) {
      return json(
        403,
        'تعديل مستوى تصعيد هذه المشكلة متاح لمنشئها أو للمسندة إليه أو لمدير قسم خدمة العملاء فقط',
      )
    }
    if (issue.status === 'Resolved' || issue.status === 'Closed') {
      return json(400, 'لا يمكن تعديل مستوى تصعيد المشكلة بعد حلها أو إغلاقها')
    }
    const body = (await request.json().catch(() => null)) as {
      escalationLevel?: EscalationLevel
    } | null
    const next = body?.escalationLevel
    if (!next || !ESCALATION_LEVELS.includes(next)) return json(400, 'مستوى التصعيد غير صالح')
    issue.escalationLevel = next
    return new HttpResponse(null, { status: 204 })
  }),
]
