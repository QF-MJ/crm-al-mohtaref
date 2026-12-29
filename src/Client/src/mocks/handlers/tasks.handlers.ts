import { http, HttpResponse, delay } from 'msw'
import { env } from '@/lib/env'
import type { TaskDetail, TaskListItem, TasksPage } from '@/features/tasks'
import { LEAD_STATUSES, type LeadStatusValue } from '@/features/tasks/leadStatuses'
import { CONTACT_STATUSES, type ContactStatusValue } from '@/features/tasks/contactStatuses'
import { mockAccounts, mockSessionAccount, type MockAccount } from './auth.handlers'

// محاكاة مطابقة لسلوك الباك (task/main + task/view-search):
// - GET /tasks: كل الفلاتر اختيارية؛ الصلاحية: منشئ = أنا، أو منفذ = أنا/موظف في قسمي، أو مدير الإدارة (الكل).
//   المهام الفرعية تظهر فقط مع GroupBySubTask=true.
// - POST /tasks: إنشاء مهمة (مع مهام فرعية لكل عميل في التثبيت/التسكين).
// - GET /tasks/{id}: شكل الرد حسب نوع المهمة (TaskRepository.GetDetailAsync).
// - PUT /tasks/{id}: المنشئ أو مدير الإدارة أو مدير قسم المنفذ فقط.
// - PATCH /campaigns/leads/{id}/status: مدير الإدارة أو مدير/موظف المبيعات المكلّف بمهمة على الـ lead.
// - GET /lookups/managers/{id}/users: للمستخدم الحالي فقط.
// البيانات في الذاكرة وتعود لحالتها الأولى عند إعادة تحميل الصفحة (عدا الحفظ في localStorage).

const PAGE_SIZE = 20
const ADMIN_DEPARTMENT = 'الإدارة'
const MANAGER = 'مدير'

type Status = 'Pending' | 'InProgress' | 'Completed' | 'Cancelled' | 'OnHold'
type Type =
  | 'Normal'
  | 'Issue'
  | 'Campaign'
  | 'Contact'
  | 'FollowUp'
  | 'Confirmation'
  | 'Placement'
  | 'SubTask'

const STATUS_NAMES: Record<Status, string> = {
  Pending: 'قيد الانتظار',
  InProgress: 'قيد التنفيذ',
  Completed: 'مكتملة',
  Cancelled: 'ملغاة',
  OnHold: 'معلقة',
}

const TYPE_NAMES: Record<Type, string> = {
  Normal: 'مهمة عادية',
  Issue: 'مشكلة',
  Campaign: 'حملة',
  Contact: 'تواصل',
  FollowUp: 'متابعة',
  Confirmation: 'تثبيت',
  Placement: 'تسكين',
  SubTask: 'مهمة فرعية',
}

interface MockStudent {
  id: string
  name: string
  /** معرّف CampaignLead كما يرسله الباك في LeadDto.Id */
  leadId: string
  leadStatus: LeadStatusValue
  /** CampaignLead.ContactStatus — لا يُرسل حالياً في LeadDto، ويُحدَّث عبر PATCH contact-status */
  leadContactStatus: ContactStatusValue
}

interface MockContact {
  id: string
  fullName: string
  phoneNumber: string
  students: MockStudent[]
}

interface MockTask {
  id: string
  title: string
  description?: string
  type: Type
  status: Status
  startTime: string
  endTime: string
  parentId?: string
  createdById: string
  assignedToId: string
  contactIds: string[]
}

const guid = (prefix: number, n: number) =>
  `${String(prefix).padStart(8, '0')}-0000-4000-8000-${String(n).padStart(12, '0')}`

// الملف الموحد في users.handlers يستخدم معرّفات بالشكل القياسي؛ جهات التواصل في المهام
// تشير إلى نفس الطلاب حتى لا يصل زر «عرض الملف» إلى 404 في وضع المحاكاة.
const profileGuid = (suffix: number) =>
  `00000000-0000-0000-0000-${String(suffix).padStart(12, '0')}`

const pad = (value: number) => String(value).padStart(2, '0')

/** تاريخ نسبي لليوم بصيغة الباك (بلا منطقة زمنية) */
function relative(days: number, hour = 9): string {
  const date = new Date()
  date.setDate(date.getDate() + days)
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(hour)}:00:00`
}

// تغييرات حالة العميل المحتمل تبقى بعد إعادة التحميل كما في الباك
const LEAD_STATUS_STORAGE_KEY = 'crm-mock-lead-status-changes'
const LEAD_CONTACT_STATUS_STORAGE_KEY = 'crm-mock-lead-contact-status-changes'

function readLeadStatusChanges(): Record<string, LeadStatusValue> {
  try {
    const saved = JSON.parse(localStorage.getItem(LEAD_STATUS_STORAGE_KEY) ?? 'null')
    return saved && typeof saved === 'object' ? saved : {}
  } catch {
    return {}
  }
}

function saveLeadStatusChange(leadId: string, status: LeadStatusValue) {
  localStorage.setItem(
    LEAD_STATUS_STORAGE_KEY,
    JSON.stringify({ ...readLeadStatusChanges(), [leadId]: status }),
  )
}

function readLeadContactStatusChanges(): Record<string, ContactStatusValue> {
  try {
    const saved = JSON.parse(localStorage.getItem(LEAD_CONTACT_STATUS_STORAGE_KEY) ?? 'null')
    return saved && typeof saved === 'object' ? saved : {}
  } catch {
    return {}
  }
}

function saveLeadContactStatusChange(leadId: string, status: ContactStatusValue) {
  localStorage.setItem(
    LEAD_CONTACT_STATUS_STORAGE_KEY,
    JSON.stringify({ ...readLeadContactStatusChanges(), [leadId]: status }),
  )
}

const taskStudent = (suffix: number, name: string, leadNumber: number): MockStudent => ({
  id: profileGuid(suffix),
  name,
  leadId: guid(7003, leadNumber),
  leadStatus: LEAD_STATUSES[leadNumber % LEAD_STATUSES.length].value,
  leadContactStatus: CONTACT_STATUSES[leadNumber % CONTACT_STATUSES.length].value,
})

const contacts: MockContact[] = [
  {
    id: profileGuid(2002),
    fullName: 'هدى العلي 3',
    phoneNumber: '0933206576',
    students: [taskStudent(7006, 'يوسف 3-1', 1), taskStudent(7007, 'سارة 3-2', 2)],
  },
  {
    id: profileGuid(2001),
    fullName: 'أبو ليان 2',
    phoneNumber: '0933068665',
    students: [taskStudent(7003, 'ليان 2-1', 3)],
  },
  {
    id: profileGuid(2004),
    fullName: 'ناديا الحسن 5',
    phoneNumber: '0944123987',
    students: [taskStudent(7012, 'عمر 5-1', 4)],
  },
  {
    id: profileGuid(2000),
    fullName: 'أم أحمد 1',
    phoneNumber: '0955321654',
    students: [],
  },
  {
    id: profileGuid(2008),
    fullName: 'ريم السيد 9',
    phoneNumber: '0966987123',
    students: [taskStudent(7024, 'نور 9-1', 5), taskStudent(7025, 'جنى 9-2', 6)],
  },
]

// طبّق الحالات المحفوظة في localStorage على البيانات الأولية
const savedLeadStatuses = readLeadStatusChanges()
const savedLeadContactStatuses = readLeadContactStatusChanges()
for (const contact of contacts) {
  for (const student of contact.students) {
    const saved = savedLeadStatuses[student.leadId]
    if (saved) student.leadStatus = saved
    const savedContact = savedLeadContactStatuses[student.leadId]
    if (savedContact) student.leadContactStatus = savedContact
  }
}

function buildTasks(): MockTask[] {
  const tasks: MockTask[] = []
  let counter = 0
  const add = (task: Omit<MockTask, 'id' | 'contactIds'> & { contactIds?: string[] }) => {
    counter += 1
    const created = { ...task, id: guid(8000, counter), contactIds: task.contactIds ?? [] }
    tasks.push(created)
    return created
  }

  const accounts = mockAccounts()
  const admin = accounts[0]

  for (const account of accounts) {
    const me = account.userId
    add({
      title: 'تجهيز تقرير أسبوعي للإدارة',
      description: 'إعداد ملخص أسبوعي بالمهام المنجزة والعالقة.',
      type: 'Normal',
      status: 'InProgress',
      startTime: relative(-2),
      endTime: relative(3, 17),
      createdById: admin.userId,
      assignedToId: me,
    })
    add({
      title: 'مراجعة ملفات العملاء المؤرشفة',
      type: 'Normal',
      status: 'Completed',
      startTime: relative(-40),
      endTime: relative(-35, 15),
      createdById: me,
      assignedToId: me,
    })

    const issue = add({
      title: 'مشكلة في دخول الطالب للمنصة',
      description: 'متابعة العملاء الذين واجهوا خطأ في تسجيل الدخول.',
      type: 'Issue',
      status: 'Pending',
      startTime: relative(-1),
      endTime: relative(6, 18),
      createdById: admin.userId,
      assignedToId: me,
    })
    for (const contactId of [contacts[3].id, contacts[0].id]) {
      add({
        title: 'اتصال بالعميل لحل مشكلة الدخول',
        type: 'SubTask',
        status: 'Pending',
        startTime: relative(0),
        endTime: relative(2, 12),
        parentId: issue.id,
        createdById: admin.userId,
        assignedToId: me,
        contactIds: [contactId],
      })
    }

    const campaign = add({
      title: 'حملة التسجيل الشتوية 2026',
      description: 'إدارة ومتابعة اتصالات الحملة مع أولياء الأمور.',
      type: 'Campaign',
      status: 'InProgress',
      startTime: relative(-10),
      endTime: relative(20, 18),
      createdById: admin.userId,
      assignedToId: me,
    })
    add({
      title: 'التواصل مع أولياء الأمور - دفعة 1',
      type: 'SubTask',
      status: 'Completed',
      startTime: relative(-9),
      endTime: relative(-5, 16),
      parentId: campaign.id,
      createdById: admin.userId,
      assignedToId: me,
      contactIds: [contacts[0].id, contacts[1].id],
    })

    const followUp = add({
      title: 'متابعة بيانات العملاء المرتبطين بالحملة',
      description:
        'مراجعة بيانات جهات التواصل المرتبطة بالحملة وتسجيل أي حاجة للمتابعة في سجل العميل.',
      type: 'FollowUp',
      status: 'OnHold',
      startTime: relative(-3),
      endTime: relative(4, 17),
      parentId: campaign.id,
      createdById: admin.userId,
      assignedToId: me,
    })
    add({
      title: 'متابعة نورة العتيبي',
      type: 'SubTask',
      status: 'InProgress',
      startTime: relative(-2),
      endTime: relative(1, 13),
      parentId: followUp.id,
      createdById: admin.userId,
      assignedToId: me,
      contactIds: [contacts[2].id, contacts[4].id],
    })
  }

  // مهام إضافية لمدير المبيعات لتجربة التنقل بين الصفحات
  const sales = accounts[1]
  for (let index = 1; index <= 22; index += 1) {
    add({
      title: `تواصل أولي مع عميل محتمل (${index})`,
      type: 'Normal',
      status: index % 3 === 0 ? 'Completed' : 'Pending',
      startTime: relative(-20 + index),
      endTime: relative(-18 + index, 16),
      createdById: sales.userId,
      assignedToId: sales.userId,
    })
  }

  return tasks
}

// التعديلات والحذف تُحفظ في localStorage حتى تبقى بعد إعادة تحميل الصفحة،
// كما في الباك الحقيقي (بيانات الـ mock نفسها تعيش في ذاكرة الصفحة فقط)
const TASKS_STORAGE_KEY = 'crm-mock-task-changes'

interface SavedTaskChanges {
  updated: Record<string, Partial<MockTask>>
  deleted: string[]
}

function readTaskChanges(): SavedTaskChanges {
  try {
    const saved = JSON.parse(localStorage.getItem(TASKS_STORAGE_KEY) ?? 'null')
    return { updated: saved?.updated ?? {}, deleted: saved?.deleted ?? [] }
  } catch {
    return { updated: {}, deleted: [] }
  }
}

function saveTaskChanges(change: (current: SavedTaskChanges) => SavedTaskChanges) {
  localStorage.setItem(TASKS_STORAGE_KEY, JSON.stringify(change(readTaskChanges())))
}

let tasks = (() => {
  const { updated, deleted } = readTaskChanges()
  return buildTasks()
    .filter((task) => !deleted.includes(task.id))
    .map((task) => (updated[task.id] ? { ...task, ...updated[task.id] } : task))
})()

const error = (status: number, message: string) =>
  HttpResponse.json({ status, message }, { status })

const sameId = (a?: string | null, b?: string | null) =>
  Boolean(a && b && a.toLowerCase() === b.toLowerCase())

const findAccount = (id?: string | null) =>
  mockAccounts().find((account) => sameId(account.userId, id))

const isAdminManager = (me: MockAccount) =>
  me.permissions.some((p) => p.departmentName === ADMIN_DEPARTMENT && p.roleName === MANAGER)

/** CurrentUserService.IsManagerInAnyDepartment: مدير في أحد أقسام الهدف */
function isManagerOf(me: MockAccount, target: MockAccount, includeAdministration = false) {
  const departments = new Set(target.permissions.map((p) => p.departmentName))
  if (includeAdministration) departments.add(ADMIN_DEPARTMENT)
  return me.permissions.some((p) => p.roleName === MANAGER && departments.has(p.departmentName))
}

/** Get*QueryHandler.IsOwnerAsync: صاحب المهام نفسه، أو مدير في قسمه، أو مدير الإدارة */
const canView = (me: MockAccount, assignee: MockAccount) =>
  sameId(me.userId, assignee.userId) || isManagerOf(me, assignee, true)

/** UpdateTaskCommandHandler.IsOwnerAsync */
function canUpdate(me: MockAccount, task: MockTask) {
  if (sameId(task.createdById, me.userId) || isAdminManager(me)) return true
  const assignee = findAccount(task.assignedToId)
  return Boolean(assignee && isManagerOf(me, assignee))
}

/** UpdateTaskStatusCommandHandler.IsOwnerAsync: المنفذ نفسه، أو مدير الإدارة، أو مدير في أحد أقسام المنفذ */
function canChangeStatus(me: MockAccount, task: MockTask) {
  if (sameId(task.assignedToId, me.userId) || isAdminManager(me)) return true
  const assignee = findAccount(task.assignedToId)
  return Boolean(assignee && isManagerOf(me, assignee))
}

const SALES_DEPARTMENT = 'المبيعات'
const EMPLOYEE = 'موظف'

/** TaskRepository.IsLeadAssignedToUserAsync: أنواع المهام التي تمنح الموظف ملكية الـ lead */
const LEAD_OWNER_TASK_TYPES = new Set<Type>(['Contact', 'FollowUp', 'Confirmation', 'Placement'])

/** UpdateLeadStatusCommandHandler.IsOwnerAsync */
function canChangeLeadStatus(me: MockAccount, contactId: string) {
  if (isAdminManager(me)) return true
  if (me.permissions.some((p) => p.departmentName === SALES_DEPARTMENT && p.roleName === MANAGER)) {
    return true
  }

  const isSalesEmployee = me.permissions.some(
    (p) => p.departmentName === SALES_DEPARTMENT && p.roleName === EMPLOYEE,
  )
  if (!isSalesEmployee) return false

  return tasks.some(
    (task) =>
      sameId(task.assignedToId, me.userId) &&
      LEAD_OWNER_TASK_TYPES.has(task.type) &&
      (task.contactIds.includes(contactId) ||
        tasks.some((sub) => sub.parentId === task.id && sub.contactIds.includes(contactId))),
  )
}

/** UpdateContactStatusCommand [AuthorizePermissions]: مدير الإدارة، مدير المبيعات، أو موظف المبيعات */
function canChangeContactStatus(me: MockAccount) {
  return (
    isAdminManager(me) ||
    me.permissions.some((p) => p.departmentName === SALES_DEPARTMENT)
  )
}

function findLead(leadId: string) {
  for (const contact of contacts) {
    const student = contact.students.find((item) => sameId(item.leadId, leadId))
    if (student) return { contact, student }
  }
  return undefined
}

const parseDate = (value: string | null) => {
  if (!value) return undefined
  const time = new Date(value.replace(/Z$/, '')).getTime()
  return Number.isNaN(time) ? undefined : time
}

// يطابق ToLeadStatusString في الباك: لا تشمل الحالة New فترجع بالإنجليزية "New"
const leadStatusName = (value: LeadStatusValue) =>
  value === 'New'
    ? 'New'
    : (LEAD_STATUSES.find((status) => status.value === value)?.backendName ?? value)

const contactsOf = (task: MockTask, withStudents: boolean) =>
  task.contactIds
    .map((id) => contacts.find((contact) => contact.id === id))
    .filter((contact): contact is MockContact => Boolean(contact))
    .map((contact) => ({
      id: contact.id,
      fullName: contact.fullName,
      phoneNumber: contact.phoneNumber,
      ...(withStudents
        ? {
            students: contact.students.map((student) => ({
              studentId: student.id,
              studentName: student.name,
              lead: {
                id: student.leadId,
                status: leadStatusName(student.leadStatus),
              },
            })),
          }
        : {}),
    }))

function toDetail(task: MockTask): TaskDetail {
  const parent = tasks.find((item) => item.id === task.parentId)
  const isIssue = (parent?.type ?? task.type) === 'Issue'
  const subTasks = tasks
    .filter(
      (item) =>
        item.type === 'SubTask' &&
        (item.parentId === task.id ||
          tasks.find((p) => p.id === item.parentId)?.parentId === task.id),
    )
    .sort((a, b) => a.startTime.localeCompare(b.startTime))

  return {
    id: task.id,
    title: task.title,
    ...(task.description ? { description: task.description } : {}),
    typeName: TYPE_NAMES[task.type],
    statusName: STATUS_NAMES[task.status],
    startTime: task.startTime,
    endTime: task.endTime,
    createdByUser: { id: task.createdById, name: findAccount(task.createdById)?.fullName ?? '' },
    assignedToUser: { id: task.assignedToId, name: findAccount(task.assignedToId)?.fullName ?? '' },
    ...(parent
      ? { parentTask: { id: parent.id, title: parent.title, typeName: TYPE_NAMES[parent.type] } }
      : {}),
    ...(task.type !== 'SubTask' && task.type !== 'Normal'
      ? {
          subTasks: subTasks.map((sub) => ({
            id: sub.id,
            statusName: STATUS_NAMES[sub.status],
            contacts: contactsOf(sub, !isIssue),
          })),
        }
      : {}),
    ...(task.type === 'SubTask' ? { contacts: contactsOf(task, !isIssue) } : {}),
  }
}

export const tasksHandlers = [
  http.get(`${env.apiUrl}/tasks`, async ({ request }) => {
    await delay(250)
    const me = mockSessionAccount(request)
    if (!me) return error(401, 'Unauthorized')

    const params = new URL(request.url).searchParams
    const get = (name: string) =>
      params.get(name) ?? params.get(name.charAt(0).toLowerCase() + name.slice(1))
    const pageNumber = Number(get('PageNumber') ?? 1)
    const from = parseDate(get('StartTime'))
    const to = parseDate(get('EndTime'))
    const assigneeId = get('AssignedToUserId')
    const creatorId = get('CreatedByUserId')
    const departmentId = get('DepartmentId')
    const type = get('Type') as Type | null
    const title = get('Title')?.trim()
    const grouped = get('GroupBySubTask') === 'true'

    if (from !== undefined && to !== undefined && to < from) {
      return error(400, 'تاريخ النهاية يجب أن يكون أكبر من أو يساوي تاريخ البداية')
    }
    if (type && (!(type in TYPE_NAMES) || type === 'SubTask')) {
      return error(400, 'لا يمكن الفلترة بنوع مهمة فرعية')
    }

    const assignee = assigneeId ? findAccount(assigneeId) : undefined
    if (assigneeId && !assignee) return error(404, `المستخدم بالمعرف ${assigneeId} غير موجود `)
    // DepartmentId: مدير القسم يرى مهام قسمه (تقريب في الـ mock: أي مدير)
    const allowed =
      isAdminManager(me) ||
      sameId(creatorId, me.userId) ||
      (assignee !== undefined && canView(me, assignee)) ||
      (Boolean(departmentId) && me.permissions.some((p) => p.roleName === MANAGER))
    if (!allowed) return error(403, 'لا تملك صلاحيات عرض هذه المهام')

    const matching = tasks
      .filter(
        (task) =>
          (!assignee || sameId(task.assignedToId, assignee.userId)) &&
          (!creatorId || sameId(task.createdById, creatorId)) &&
          (!title || task.title.includes(title)) &&
          (!type || task.type === type) &&
          (from === undefined || (parseDate(task.startTime) ?? 0) >= from) &&
          (to === undefined || (parseDate(task.endTime) ?? 0) <= to),
      )
      .filter((task) =>
        grouped ? task.type === 'SubTask' && task.parentId : task.type !== 'SubTask',
      )
      .sort((a, b) => b.endTime.localeCompare(a.endTime))

    const pageItems = matching.slice((pageNumber - 1) * PAGE_SIZE, pageNumber * PAGE_SIZE)
    const page = { pageNumber, hasNextPage: matching.length > pageNumber * PAGE_SIZE }

    if (grouped) {
      const groupTasks: NonNullable<TasksPage['groupTasks']> = {}
      for (const sub of pageItems) {
        const parent = tasks.find((task) => task.id === sub.parentId)
        if (!parent) continue
        groupTasks[parent.id] ??= {
          title: parent.title,
          assignedToUserFullName: findAccount(parent.assignedToId)?.fullName,
          statusName: STATUS_NAMES[parent.status],
          subTasks: [],
        }
        groupTasks[parent.id].subTasks.push({
          id: sub.id,
          statusName: STATUS_NAMES[sub.status],
          contacts: contactsOf(sub, false),
        })
      }
      return HttpResponse.json({ page, groupTasks } satisfies TasksPage)
    }

    const items: TaskListItem[] = pageItems.map((task) => ({
      id: task.id,
      title: task.title,
      typeName: TYPE_NAMES[task.type],
      statusName: STATUS_NAMES[task.status],
      endTime: task.endTime,
      assignedToUserFullName: findAccount(task.assignedToId)?.fullName,
    }))
    return HttpResponse.json({ page, tasks: items } satisfies TasksPage)
  }),

  // GET /tasks/by-campaign/{campaignId}: مهمة الحملة (الـ mock لا يربط الحملات بالمهام، فيرجع أول مهمة حملة)
  http.get(`${env.apiUrl}/tasks/by-campaign/:campaignId`, async ({ request }) => {
    await delay(150)
    const me = mockSessionAccount(request)
    if (!me) return error(401, 'Unauthorized')
    const salesManager = me.permissions.some(
      (p) => p.departmentName === SALES_DEPARTMENT && p.roleName === MANAGER,
    )
    if (!isAdminManager(me) && !salesManager) return error(403, 'لا تملك الصلاحيات الكافية')
    const task = tasks.find((item) => item.type === 'Campaign')
    if (!task) return error(404, 'لا توجد مهمة مرتبطة بالحملة')
    return HttpResponse.json({ id: task.id, title: task.title })
  }),

  http.get(`${env.apiUrl}/tasks/:taskId`, async ({ request, params }) => {
    await delay(200)
    const me = mockSessionAccount(request)
    if (!me) return error(401, 'Unauthorized')

    const task = tasks.find((item) => sameId(item.id, String(params.taskId)))
    if (!task) return error(404, `المهمة بالمعرف"${String(params.taskId)}" غير موجودة`)

    const assignee = findAccount(task.assignedToId)
    if (!assignee || !canView(me, assignee)) {
      return error(403, `لا تملك صلاحيات عرض مهام المستخدم بالمعرف ${task.assignedToId}`)
    }
    return HttpResponse.json(toDetail(task))
  }),

  http.put(`${env.apiUrl}/tasks/:taskId`, async ({ request, params }) => {
    await delay(300)
    const me = mockSessionAccount(request)
    if (!me) return error(401, 'Unauthorized')

    const body = (await request.json()) as {
      title?: string
      description?: string | null
      status?: Status
      startTime?: string
      endTime?: string
      assignedToUserId?: string
    }

    // UpdateTaskCommandValidator
    if (!body.title?.trim()) return error(400, 'عنوان المهمة مطلوب')
    if (body.title.length > 200) return error(400, 'يجب ألا يتجاوز عنوان المهمة 200 حرف')
    if (body.description && body.description.length > 2000) {
      return error(400, 'يجب ألا يتجاوز وصف المهمة 2000 حرف')
    }
    if (!body.status || !(body.status in STATUS_NAMES)) return error(400, 'حالة المهمة غير صالحة')
    const start = parseDate(body.startTime ?? null)
    const end = parseDate(body.endTime ?? null)
    if (start === undefined) return error(400, 'وقت بدء المهمة مطلوب')
    if (end === undefined) return error(400, 'وقت انتهاء المهمة مطلوب')
    const startDay = new Date(start)
    startDay.setHours(0, 0, 0, 0)
    if (end < startDay.getTime()) {
      return error(400, 'يجب أن يكون وقت الانتهاء مساوياً لتاريخ البدء أو بعده')
    }
    if (!body.assignedToUserId) return error(400, 'معرّف المستخدم المكلّف مطلوب')

    const task = tasks.find((item) => sameId(item.id, String(params.taskId)))
    if (!task) return error(404, `المهمة بالمعرف ${String(params.taskId)} غير موجودة`)
    if (!canUpdate(me, task)) {
      return error(403, 'تعديل هذه المهمة متاح لمنشئها أو لمدير الإدارة أو لمدير قسم المنفذ فقط')
    }

    if (!sameId(body.assignedToUserId, task.assignedToId)) {
      const assignee = findAccount(body.assignedToUserId)
      if (!assignee) return error(404, `المستخدم بالمعرف ${body.assignedToUserId} غير موجود`)
      const allowed =
        sameId(assignee.userId, me.userId) || isAdminManager(me) || isManagerOf(me, assignee)
      if (!allowed) {
        return error(
          403,
          `لا تملك صلاحية إسناد المهمة إلى المستخدم بالمعرف ${body.assignedToUserId}`,
        )
      }
    }

    tasks = tasks.map((item) =>
      item.id === task.id
        ? {
            ...item,
            title: body.title!.trim(),
            description: body.description?.trim() || undefined,
            status: body.status!,
            startTime: body.startTime!,
            endTime: body.endTime!,
            assignedToId: body.assignedToUserId!,
          }
        : item,
    )
    const saved = tasks.find((item) => item.id === task.id)
    if (saved) {
      saveTaskChanges((current) => ({
        ...current,
        updated: { ...current.updated, [saved.id]: saved },
      }))
    }
    return new HttpResponse(null, { status: 204 })
  }),

  // PATCH /tasks/{id}/status { taskStatus } → 204، كما في UpdateTaskStatusCommandHandler:
  // validator (400) ثم 404 ثم IsOwnerAsync: المنفذ نفسه، أو مدير الإدارة، أو مدير في أحد أقسام المنفذ
  http.patch(`${env.apiUrl}/tasks/:taskId/status`, async ({ request, params }) => {
    await delay(250)
    const me = mockSessionAccount(request)
    if (!me) return error(401, 'Unauthorized')

    const body = (await request.json().catch(() => null)) as { taskStatus?: Status } | null
    if (!body?.taskStatus || !(body.taskStatus in STATUS_NAMES)) {
      return error(400, 'حالة المهمة غير صالحة')
    }

    const task = tasks.find((item) => sameId(item.id, String(params.taskId)))
    if (!task) return error(404, 'المهمة غير موجودة')
    if (!canChangeStatus(me, task)) return error(403, 'ليس لديك صلاحية لتحديث حالة المهمة')

    tasks = tasks.map((item) =>
      item.id === task.id ? { ...item, status: body.taskStatus! } : item,
    )
    const saved = tasks.find((item) => item.id === task.id)
    if (saved) {
      saveTaskChanges((current) => ({
        ...current,
        updated: { ...current.updated, [saved.id]: saved },
      }))
    }
    return new HttpResponse(null, { status: 204 })
  }),

  // DeleteTaskCommand: مدير الإدارة فقط؛ 409 لمهمة فرعية أو لمهمة لها مهام فرعية
  http.delete(`${env.apiUrl}/tasks/:taskId`, async ({ request, params }) => {
    await delay(250)
    const me = mockSessionAccount(request)
    if (!me) return error(401, 'Unauthorized')
    if (!isAdminManager(me)) return error(403, 'ليس لديك صلاحية لتنفيذ هذا الإجراء')

    const task = tasks.find((item) => sameId(item.id, String(params.taskId)))
    if (!task) return error(404, `المهمة بالمعرف ${String(params.taskId)} غير موجودة`)
    if (task.parentId || tasks.some((item) => item.parentId === task.id)) {
      return error(409, 'لا يمكن حذف المهمة لوجود مهام فرعية أو طلاب مرتبطين بها')
    }
    tasks = tasks.filter((item) => item.id !== task.id)
    saveTaskChanges((current) => ({ ...current, deleted: [...current.deleted, task.id] }))
    return new HttpResponse(null, { status: 204 })
  }),

  // CampaignsController.UpdateLeadStatus: يحدّث CampaignLead.Status ويرجّع 204
  http.patch(`${env.apiUrl}/campaigns/leads/:leadId/status`, async ({ request, params }) => {
    await delay(250)
    const me = mockSessionAccount(request)
    if (!me) return error(401, 'Unauthorized')

    const body = (await request.json()) as { status?: LeadStatusValue }
    if (!body.status || !LEAD_STATUSES.some((item) => item.value === body.status)) {
      return error(400, 'حالة العميل المحتمل غير صالحة')
    }

    const leadId = String(params.leadId)
    const found = findLead(leadId)
    if (!found) return error(404, `العميل المحتمل ذو المعرف '${leadId}' غير موجود`)

    if (!canChangeLeadStatus(me, found.contact.id)) {
      return error(403, `ليس لديك صلاحية لتعديل حالة العميل المحتمل ذو المعرف '${leadId}'`)
    }

    found.student.leadStatus = body.status
    saveLeadStatusChange(found.student.leadId, body.status)
    return new HttpResponse(null, { status: 204 })
  }),

  // CampaignsController.UpdateContactStatus: يحدّث CampaignLead.ContactStatus ويرجّع 204
  http.patch(`${env.apiUrl}/campaigns/leads/:leadId/contact-status`, async ({ request, params }) => {
    await delay(250)
    const me = mockSessionAccount(request)
    if (!me) return error(401, 'Unauthorized')

    const body = (await request.json()) as { status?: ContactStatusValue }
    if (!body.status || !CONTACT_STATUSES.some((item) => item.value === body.status)) {
      return error(400, 'حالة التواصل غير صالحة')
    }

    const leadId = String(params.leadId)
    const found = findLead(leadId)
    if (!found) return error(404, `العميل بالمعرف ${leadId} غير موجود`)

    if (!canChangeContactStatus(me)) {
      return error(403, 'ليس لديك صلاحية لتعديل حالة التواصل')
    }

    found.student.leadContactStatus = body.status
    saveLeadContactStatusChange(found.student.leadId, body.status)
    return new HttpResponse(null, { status: 204 })
  }),

  http.get(`${env.apiUrl}/lookups/managers/:managerId/users`, async ({ request, params }) => {
    await delay(150)
    const me = mockSessionAccount(request)
    if (!me) return error(401, 'Unauthorized')
    if (!sameId(String(params.managerId), me.userId)) {
      return error(403, 'لا يمكنك عرض المستخدمين التابعين لمدير آخر')
    }

    // LookupRepository.GetUsersByManagerIdAsync: مدير الإدارة يرى الجميع،
    // وغيره يرى زملاء أقسامه التي يديرها (دون نفسه)
    const managed = new Set(
      me.permissions.filter((p) => p.roleName === MANAGER).map((p) => p.departmentName),
    )
    const users = mockAccounts().filter(
      (account) =>
        managed.has(ADMIN_DEPARTMENT) ||
        (!sameId(account.userId, me.userId) &&
          account.permissions.some((p) => managed.has(p.departmentName))),
    )
    return HttpResponse.json(users.map((user) => ({ id: user.userId, name: user.fullName })))
  }),
]
