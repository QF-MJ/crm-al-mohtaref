import { http, HttpResponse, delay } from 'msw'
import { env } from '@/lib/env'
import type {
  Contact,
  ContactNote,
  ContactsPage,
  StudentEnrollment,
  StudentPayment,
  UnifiedProfile,
} from '@/features/clients'
import type { LookupsResponse } from '@/features/lookups'
import { campaignLookupItems, platforms } from './campaigns.handlers'
import { mockSessionAccount, registerMockPasswordChange } from './auth.handlers'
import { lookupEnums } from './lookupEnums'
import { fields, tags } from './sheets.handlers'
import type {
  ResetUserPasswordInput,
  UserCreateInput,
  UserDetail,
  UserListItem,
  UserUpdateInput,
  UsersPage,
} from '@/features/users'

// محاكاة لعقد الباك: كل المعرّفات Guid، وردود الصفحات { items, page }.
// ملاحظة: تقييد النطاق حسب القسم يتم على الباك الحقيقي؛ هنا نعيد البيانات المطابقة للفلاتر فقط.

const guid = (suffix: number) => `00000000-0000-0000-0000-${String(suffix).padStart(12, '0')}`
const PAGE_SIZE = 20

export const departments = [
  { id: guid(101), name: 'المبيعات' },
  { id: guid(102), name: 'التسويق' },
  { id: guid(103), name: 'خدمة العملاء' },
  { id: guid(104), name: 'التوجيه الأكاديمي' },
  { id: guid(105), name: 'الإدارة' },
]

const roles = [
  { id: 'Employee', name: 'موظف' },
  { id: 'Manager', name: 'مدير' },
]

// الباك يرسل قيمة تعداد الدور (Employee | Manager)، والموك يخزّن الاسم العربي.
const ROLE_NAMES: Record<string, string> = { Employee: 'موظف', Manager: 'مدير' }
const roleNameFor = (value: string | undefined) =>
  value ? (ROLE_NAMES[value] ?? value) : undefined

const tracks = [
  { id: guid(301), name: 'البرمجة للأطفال' },
  { id: guid(302), name: 'اللغة الإنجليزية للأطفال' },
]

const seededNames = [
  'مدير النظام',
  'أحمد خالد الحسن',
  'سارة محمد العلي',
  'عمر يوسف حداد',
  'ليلى حسام الدين',
  'محمد أنس قباني',
  'رنا سمير الخطيب',
  'يوسف عدنان درويش',
  'هبة الله مصطفى',
  'كريم وائل شاهين',
  'دانا فادي منصور',
  'طارق نزار السيد',
  'ميساء جمال ديب',
  'باسل رامي حمدان',
  'نور الهدى بكري',
  'زياد ماهر عيسى',
  'لانا عماد يونس',
  'حسين علي إبراهيم',
  'مرح سليم الأحمد',
  'فراس غسان نصر',
  'ريم أيمن سلوم',
  'ماهر بشير العمر',
  'جود طلال مراد',
  'سامر هشام عباس',
  'آلاء رياض ناصر',
]

interface MockPermission {
  id: string
  departmentId: string
  roleId: string
  departmentName: string
  roleName: string
}

interface MockUser extends UserListItem {
  permissions: MockPermission[]
}

function createPermission(
  departmentIndex: number,
  roleIndex: number,
  suffix: number,
): MockPermission {
  const department = departments[departmentIndex]
  const role = roles[roleIndex]
  return {
    id: guid(suffix),
    departmentId: department.id,
    roleId: role.id,
    departmentName: department.name,
    roleName: role.name,
  }
}

function createSeedUsers(): MockUser[] {
  return seededNames.map((fullName, index) => {
    const accountName = index === 0 ? 'admin' : `user${String(index).padStart(2, '0')}`
    // admin: مدير/الإدارة — والباقي موزعون على 4 أقسام، كل خامس موظف مدير
    const permission =
      index === 0
        ? createPermission(4, 1, 5000)
        : createPermission((index - 1) % 4, index % 5 === 0 ? 1 : 0, 5000 + index)

    return {
      id: guid(1000 + index),
      accountName,
      fullName,
      email: `${accountName}@almohtaref.local`,
      // الأدمن يبقى نشطاً دائماً حتى لا تظهر بيانات العرض بحالة غير منطقية
      isActive: index === 0 ? true : index % 7 !== 0,
      permissions: [permission],
    }
  })
}

const users = createSeedUsers()

const contactNames = [
  'أم أحمد',
  'أبو ليان',
  'هدى العلي',
  'سامي درويش',
  'ناديا الحسن',
  'أم يوسف',
  'فادي منصور',
  'ريم السيد',
  'خالد الحلبي',
  'لمى الشامي',
]

const studentNames = ['أحمد', 'ليان', 'يوسف', 'سارة', 'عمر', 'لمى', 'آدم', 'نور', 'جنى', 'زياد']

function createContacts(): Contact[] {
  return Array.from({ length: 28 }, (_, index) => {
    const studentsCount = index % 3
    return {
      id: guid(2000 + index),
      name: `${contactNames[index % contactNames.length]} ${index + 1}`,
      students: Array.from({ length: studentsCount }, (_unused, studentIndex) => ({
        id: guid(7000 + index * 3 + studentIndex),
        name: `${studentNames[(index + studentIndex) % studentNames.length]} ${
          index + 1
        }-${studentIndex + 1}`,
      })),
    }
  })
}

const contacts = createContacts()

// تعديل بيانات العميل يحفظ الهاتف والوسوم في الذاكرة حتى تنعكس على الملف الموحد.
const contactPhones = new Map<string, string>()
const contactTagIds = new Map<string, string[]>()
// رقم افتراضي فريد لكل جهة تواصل بصيغة الباك (+?[0-9]{7,15}) حتى يمكن تجربة تعارض الأرقام (409)
const contactPhone = (contactId: string) =>
  contactPhones.get(contactId) ?? `+96655${contactId.replace(/\D/g, '').slice(-7).padStart(7, '0')}`

const contactTagIdsFor = (contactId: string) =>
  contactTagIds.get(contactId) ?? [tags[0].id, tags[2].id]

const listItem = (user: MockUser): UserListItem => {
  const { id, accountName, fullName, email, isActive } = user
  return { id, accountName, fullName, email, isActive }
}

const userDetail = (user: MockUser): UserDetail => ({
  ...listItem(user),
  permissions: user.permissions.map(({ id, departmentName, roleName }) => ({
    id,
    departmentName,
    roleName,
  })),
})

function paginate<T>(items: T[], pageNumber: number) {
  const start = (pageNumber - 1) * PAGE_SIZE
  return {
    slice: items.slice(start, start + PAGE_SIZE),
    page: { pageNumber, hasNextPage: start + PAGE_SIZE < items.length },
  }
}

// GET /lookups/tags and /lookups/campaigns: contains search, ordered by name
function lookupPage(request: Request, searchParam: string, items: { id: string; name: string }[]) {
  const params = new URL(request.url).searchParams
  const search = params.get(searchParam)?.trim().toLocaleLowerCase() ?? ''
  const matches = items
    .filter((item) => item.name.toLocaleLowerCase().includes(search))
    .sort((a, b) => a.name.localeCompare(b.name, 'ar'))
  const { slice, page } = paginate(matches, Math.max(1, Number(params.get('pageNumber')) || 1))
  return { items: slice, page }
}

export const usersHandlers = [
  http.get(`${env.apiUrl}/lookups`, () => {
    const body: LookupsResponse = { departments, tracks, platforms, fields, ...lookupEnums }
    return HttpResponse.json(body)
  }),

  http.get(`${env.apiUrl}/lookups/tags`, async ({ request }) => {
    await delay(200)
    return HttpResponse.json(lookupPage(request, 'name', tags))
  }),

  http.get(`${env.apiUrl}/lookups/campaigns`, async ({ request }) => {
    await delay(200)
    const { items, page } = lookupPage(request, 'title', campaignLookupItems())
    return HttpResponse.json({ items: items.map(({ id, name }) => ({ id, title: name })), page })
  }),

  http.get(`${env.apiUrl}/users`, async ({ request }) => {
    await delay(200)
    const params = new URL(request.url).searchParams
    const pageNumber = Math.max(1, Number(params.get('pageNumber')) || 1)
    const name = params.get('name')?.trim().toLocaleLowerCase('ar')
    const accountName = params.get('accountName')?.trim().toLocaleLowerCase('ar')
    const email = params.get('email')?.trim().toLocaleLowerCase('ar')
    const isActiveValue = params.get('isActive')
    const isActive = isActiveValue === null ? undefined : isActiveValue.toLowerCase() === 'true'
    const role = roleNameFor(params.get('role') ?? undefined)
    const departmentId = params.get('departmentId') ?? undefined

    const filtered = users.filter(
      (user) =>
        (!name || user.fullName.toLocaleLowerCase('ar').includes(name)) &&
        (!accountName || user.accountName.toLocaleLowerCase('ar').includes(accountName)) &&
        (!email || user.email.toLocaleLowerCase('ar').includes(email)) &&
        (isActive === undefined || user.isActive === isActive) &&
        (!role && !departmentId
          ? true
          : user.permissions.some(
              (permission) =>
                (!role || permission.roleName === role) &&
                (!departmentId || permission.departmentId === departmentId),
            )),
    )

    const { slice, page } = paginate(filtered, pageNumber)
    const body: UsersPage = { items: slice.map(listItem), page }
    return HttpResponse.json(body)
  }),

  http.get(`${env.apiUrl}/users/:id`, ({ params }) => {
    const user = users.find((item) => item.id === params.id)
    return user
      ? HttpResponse.json(userDetail(user))
      : HttpResponse.json({ status: 404, message: 'المستخدم غير موجود' }, { status: 404 })
  }),

  http.post(`${env.apiUrl}/users`, async ({ request }) => {
    const body = (await request.json()) as UserCreateInput
    await delay(250)
    const accountName = body.accountName.trim()
    const email = body.email.trim()

    if (
      users.some(
        (user) =>
          user.accountName.toLocaleLowerCase('ar') === accountName.toLocaleLowerCase('ar') ||
          user.email.toLocaleLowerCase('ar') === email.toLocaleLowerCase('ar'),
      )
    ) {
      return HttpResponse.json(
        { status: 409, message: 'البريد الإلكتروني أو اسم الحساب مستخدم مسبقاً' },
        { status: 409 },
      )
    }

    const permissions: MockPermission[] = []
    for (const [index, input] of (body.permissions ?? []).entries()) {
      const departmentIndex = departments.findIndex((item) => item.id === input.departmentId)
      const roleIndex = roles.findIndex((item) => item.id === input.role)
      if (departmentIndex < 0 || roleIndex < 0) {
        return HttpResponse.json({ status: 400, message: 'قسم أو دور غير صالح' }, { status: 400 })
      }
      permissions.push(createPermission(departmentIndex, roleIndex, 6000 + index))
    }

    const id = guid(users.length + 1)
    users.push({
      id,
      accountName,
      fullName: body.fullName.trim(),
      email,
      isActive: true,
      permissions,
    })
    return HttpResponse.json(id, { status: 201 })
  }),

  http.put(`${env.apiUrl}/users/:id`, async ({ params, request }) => {
    const user = users.find((item) => item.id === params.id)
    if (!user) {
      return HttpResponse.json({ status: 404, message: 'المستخدم غير موجود' }, { status: 404 })
    }

    const body = (await request.json()) as UserUpdateInput
    await delay(250)
    user.accountName = body.accountName
    user.fullName = body.fullName
    user.email = body.email
    if (body.isActive !== undefined && body.isActive !== null) {
      user.isActive = body.isActive
    }

    const permissions: MockPermission[] = []
    for (const [index, permission] of body.permissions.entries()) {
      const departmentIndex = departments.findIndex((item) => item.id === permission.departmentId)
      const roleIndex = roles.findIndex((item) => item.id === permission.role)
      if (departmentIndex < 0 || roleIndex < 0) {
        return HttpResponse.json({ status: 400, message: 'قسم أو دور غير صالح' }, { status: 400 })
      }
      permissions.push(createPermission(departmentIndex, roleIndex, 6100 + index))
    }
    user.permissions = permissions
    return new HttpResponse(null, { status: 204 })
  }),

  // POST /api/auth/reset-password — الجسم { userId, newPassword, confirmPassword }
  http.post(`${env.apiUrl}/auth/reset-password`, async ({ request }) => {
    const body = (await request.json()) as ResetUserPasswordInput & { userId?: string }
    await delay(700)

    const user = users.find((item) => item.id === body.userId)
    if (!user) {
      return HttpResponse.json({ status: 404, message: 'المستخدم غير موجود' }, { status: 404 })
    }
    // الباك يفرض التطابق والحد الأدنى للطول قبل التشفير
    if (!body.newPassword || body.newPassword.length < 8) {
      return HttpResponse.json(
        { status: 400, message: 'كلمة المرور يجب أن تتكون من 8 خانات على الأقل' },
        { status: 400 },
      )
    }
    if (body.newPassword !== body.confirmPassword) {
      return HttpResponse.json(
        { status: 400, message: 'كلمتا المرور غير متطابقتين' },
        { status: 400 },
      )
    }

    // يجعل كلمة المرور الجديدة صالحة والقديمة غير صالحة عند محاكاة تسجيل الدخول
    registerMockPasswordChange(user.accountName, body.newPassword)
    return new HttpResponse(null, { status: 204 })
  }),
]

// الملف الموحد: نقطة الدخول أصبحت بالطالب، والرد { contact, student } بأقسام اختيارية.
// الموك يبني نفس شكل عقد الباك ولا يفرض صلاحيات الأقسام.
const contactNotes = new Map<string, ContactNote[]>()

function seededContactNotes(contactId: string, contactName: string): ContactNote[] {
  const existing = contactNotes.get(contactId)
  if (existing) return existing
  const notes: ContactNote[] = [
    {
      id: guid(8100 + (Number(contactId.slice(-3)) || 0)),
      text: `تم التواصل مع ${contactName} وتأكيد بيانات الطالب.`,
      createdByUserName: 'سارة محمد العلي',
    },
  ]
  contactNotes.set(contactId, notes)
  return notes
}

const addedPayments = new Map<string, StudentPayment[]>()

// Enrollments created during the session, by student id
const addedEnrollments = new Map<string, StudentEnrollment[]>()

const studentIndexOf = (studentId: string) =>
  Math.max(
    0,
    contacts
      .find((contact) => contact.students.some((student) => student.id === studentId))
      ?.students.findIndex((student) => student.id === studentId) ?? 0,
  )

export const isMockStudentEnrolled = (studentId: string, courseId: string) =>
  courseId === guid(9400 + studentIndexOf(studentId)) ||
  (addedEnrollments.get(studentId) ?? []).some((item) => item.courseId === courseId)

export function addMockEnrollment(
  studentId: string,
  course: { courseId: string; courseName: string },
  payment: number,
) {
  const id = crypto.randomUUID()
  addedEnrollments.set(studentId, [
    ...(addedEnrollments.get(studentId) ?? []),
    { ...course, id, totalPayment: payment, payments: [], createdByUserName: 'مدير النظام' },
  ])
  return id
}

function buildUnifiedProfile(
  target: { contactId: string | null; studentId: string | null },
  requested: Set<string>,
): UnifiedProfile | null {
  const { contactId, studentId } = target
  const contact = contacts.find((item) =>
    contactId ? item.id === contactId : item.students.some((student) => student.id === studentId),
  )
  const student = contact?.students.find((item) => item.id === studentId)
  if (!contact || (!contactId && !student)) return null

  const wants = (section: string) => requested.size === 0 || requested.has(section)
  const studentIndex = student ? contact.students.indexOf(student) : 0

  return {
    contact: {
      mainInfo: wants('ContactMainInfo')
        ? {
            id: contact.id,
            fullName: contact.name,
            phoneNumber: contactPhone(contact.id),
            createdByUserName: 'مدير النظام',
          }
        : undefined,
      notes: wants('ContactNotes')
        ? seededContactNotes(contact.id, contact.name)
        : undefined,
      tags: wants('ContactTags')
        ? contactTagIdsFor(contact.id).flatMap((tagId) => {
            const tag = tags.find((item) => item.id === tagId)
            return tag ? [{ id: tag.id, name: tag.name }] : []
          })
        : undefined,
      students: wants('ContactStudents')
        ? contact.students.map((item) => ({ id: item.id, name: item.name }))
        : undefined,
    },
    student: student && {
      mainInfo: {
        id: student.id,
        fullName: student.name,
        createdByUserName: 'سارة محمد العلي',
      },
      tags: wants('StudentTags')
        ? [tags[1], tags[3]].map((tag) => ({ id: tag.id, name: tag.name }))
        : undefined,
      campaignLeads: wants('StudentCampaignLeads')
        ? [
            {
              id: guid(9100 + studentIndex),
              campaignTitle: campaignLookupItems()[0].name,
              leadStatus: studentIndex === 0 ? 'قيد التفاوض' : 'تم التثبيت',
            },
            {
              id: guid(9200 + studentIndex),
              campaignTitle: campaignLookupItems()[1].name,
              leadStatus: 'جديد',
            },
          ]
        : undefined,
      enrollments:
        wants('StudentEnrollments') || wants('StudentPayments')
          ? [
              {
                id: guid(9300 + studentIndex),
                courseId: guid(9400 + studentIndex),
                courseName: 'البرمجة للأطفال — المستوى الأول',
                createdByUserName: 'مدير النظام',
                totalPayment: (addedPayments.get(guid(9300 + studentIndex)) ?? []).reduce(
                  (sum, payment) => sum + payment.amount,
                  750,
                ),
                payments: wants('StudentPayments')
                  ? [
                      {
                        id: guid(9500 + studentIndex),
                        amount: 450,
                        createdByUserName: 'مدير النظام',
                        receiptUrl: 'https://example.com/receipt.pdf',
                      },
                      {
                        id: guid(9600 + studentIndex),
                        amount: 300,
                        createdByUserName: 'سارة محمد العلي',
                        receiptUrl: '',
                      },
                      ...(addedPayments.get(guid(9300 + studentIndex)) ?? []),
                    ]
                  : undefined,
              },
              ...(addedEnrollments.get(student.id) ?? []).map((enrollment) => {
                const payments = addedPayments.get(enrollment.id) ?? []
                return {
                  ...enrollment,
                  totalPayment: payments.reduce(
                    (sum, payment) => sum + payment.amount,
                    enrollment.totalPayment ?? 0,
                  ),
                  payments: wants('StudentPayments') ? payments : undefined,
                }
              }),
            ]
          : undefined,
    },
  }
}

export const contactsHandlers = [
  // Assumed contract: the backend has no payment endpoint yet
  http.post(`${env.apiUrl}/enrollment/:enrollmentId/payments`, async ({ params, request }) => {
    await delay(250)
    const enrollmentId = String(params.enrollmentId)
    const body = (await request.json()) as { amountPaid?: number; receiptUrl?: string }
    if (!body.amountPaid || body.amountPaid <= 0) {
      return HttpResponse.json(
        { status: 400, message: 'يجب أن يكون المبلغ أكبر من صفر' },
        { status: 400 },
      )
    }
    const id = crypto.randomUUID()
    addedPayments.set(enrollmentId, [
      ...(addedPayments.get(enrollmentId) ?? []),
      {
        id,
        amount: body.amountPaid,
        createdByUserName: 'مدير النظام',
        receiptUrl: body.receiptUrl ?? '',
      },
    ])
    return HttpResponse.json(id, { status: 201 })
  }),

  http.get(`${env.apiUrl}/contacts`, async ({ request }) => {
    await delay(200)
    const params = new URL(request.url).searchParams

    // GetContactsQuery permissions and GetContactsQueryHandler.IsOwnerAsync
    const pairs = mockSessionAccount(request)?.permissions ?? []
    const fullAccess = pairs.some(
      (pair) => pair.roleName === 'مدير' && ['الإدارة', 'المبيعات'].includes(pair.departmentName),
    )
    const restricted = ['campaignId', 'trackId', 'leadStatus', 'tagIds'].some((key) =>
      params.has(key),
    )
    if (!fullAccess && (restricted || !pairs.some((p) => p.departmentName === 'خدمة العملاء'))) {
      return HttpResponse.json(
        { status: 403, message: 'ليس لديك صلاحية استخدام هذه الفلاتر للبحث في العملاء' },
        { status: 403 },
      )
    }

    const pageNumber = Math.max(1, Number(params.get('pageNumber')) || 1)
    const contactName = params.get('contactName')?.trim()
    const studentName = params.get('studentName')?.trim()
    const phoneNumber = params.get('phoneNumber')?.trim()

    const filtered = contacts.filter(
      (contact) =>
        (!contactName || contact.name.includes(contactName)) &&
        (!studentName || contact.students.some((student) => student.name.includes(studentName))) &&
        (!phoneNumber || contactPhone(contact.id).includes(phoneNumber)),
    )

    const { slice, page } = paginate(filtered, pageNumber)
    const body: ContactsPage = { items: slice, page }
    return HttpResponse.json(body)
  }),

  // GET /api/contacts/profile?ContactId|StudentId&Sections=...
  http.get(`${env.apiUrl}/contacts/profile`, async ({ request }) => {
    await delay(200)
    const query = new URL(request.url).searchParams
    const requested = new Set(query.getAll('Sections'))
    const body = buildUnifiedProfile(
      { contactId: query.get('ContactId'), studentId: query.get('StudentId') },
      requested,
    )
    if (!body) {
      return HttpResponse.json({ status: 404, message: 'Student not found' }, { status: 404 })
    }
    return HttpResponse.json(body)
  }),

  // يعكس PUT /api/contacts/{contactId} بجسم { fullName, phoneNumber, tagIds }:
  // UpdateContactCommandValidator (400) ثم UpdateContactCommandHandler (404 / 409) ثم 204
  http.put(`${env.apiUrl}/contacts/:contactId`, async ({ params, request }) => {
    await delay(250)
    const contactId = String(params.contactId ?? '')
    const body = (await request.json().catch(() => null)) as {
      fullName?: unknown
      phoneNumber?: unknown
      tagIds?: unknown
    } | null

    const fullName = typeof body?.fullName === 'string' ? body.fullName : ''
    const phoneNumber = typeof body?.phoneNumber === 'string' ? body.phoneNumber : ''
    const tagIds = Array.isArray(body?.tagIds) ? body.tagIds.map(String) : null

    const validationErrors = [
      !fullName.trim() && "'Full Name' must not be empty.",
      fullName.length > 200 && "The length of 'Full Name' must be 200 characters or fewer.",
      !/^\+?[0-9]{7,15}$/.test(phoneNumber) && 'رقم الهاتف غير صالح',
      tagIds && tagIds.length > 50 && 'لا يمكن إضافة أكثر من 50 تاغ',
      tagIds && new Set(tagIds).size !== tagIds.length && 'التاغز مكررة',
    ].filter(Boolean)
    if (validationErrors.length > 0) {
      return HttpResponse.json(
        { status: 400, message: validationErrors.join(' ') },
        { status: 400 },
      )
    }

    const contact = contacts.find((item) => item.id === contactId)
    if (!contact) {
      return HttpResponse.json({ status: 404, message: 'جهة الاتصال غير موجودة' }, { status: 404 })
    }
    if (contacts.some((item) => item.id !== contactId && contactPhone(item.id) === phoneNumber)) {
      return HttpResponse.json({ status: 409, message: 'رقم الهاتف مستخدم مسبقاً' }, { status: 409 })
    }
    if (tagIds?.some((tagId) => !tags.some((tag) => tag.id === tagId))) {
      return HttpResponse.json(
        { status: 404, message: 'واحد أو أكثر من التاغز غير موجود' },
        { status: 404 },
      )
    }

    contact.name = fullName
    contactPhones.set(contactId, phoneNumber)
    // الباك يزامن الوسوم دائماً: غياب tagIds يعني مسح وسوم جهة التواصل
    contactTagIds.set(contactId, tagIds ?? [])

    return new HttpResponse(null, { status: 204 })
  }),

  // يعكس عقد الباك: POST /api/contacts/{contactId}/notes بجسم { text } ويرجع Guid
  http.post(`${env.apiUrl}/contacts/:contactId/notes`, async ({ params, request }) => {
    await delay(200)
    const contactId = String(params.contactId ?? '')
    const body = (await request.json().catch(() => null)) as { text?: unknown } | null
    const text = typeof body?.text === 'string' ? body.text.trim() : ''

    const contact = contacts.find((item) => item.id === contactId)
    if (!contact) {
      return HttpResponse.json(
        { status: 404, message: 'العميل غير موجود.' },
        { status: 404 },
      )
    }
    if (!text) {
      return HttpResponse.json({ status: 400, message: 'نص الملاحظة مطلوب.' }, { status: 400 })
    }
    if (text.length > 2000) {
      return HttpResponse.json(
        { status: 400, message: 'نص الملاحظة يجب ألا يتجاوز 2000 حرف.' },
        { status: 400 },
      )
    }

    const note: ContactNote = {
      id: crypto.randomUUID(),
      text,
      createdByUserName: 'مدير النظام',
    }
    seededContactNotes(contactId, contact.name).unshift(note)

    return HttpResponse.json(note.id)
  }),
]
