import { http, HttpResponse, delay } from 'msw'
import { env } from '@/lib/env'
import type { CourseRequest } from '@/features/courses'
import { campaignLookupItems } from './campaigns.handlers'

// محاكاة CoursesController بالعقد المقصود (الفلاتر والصفحات تعمل ويرجع page)،
// حتى نختبر واجهة الفلاتر قبل أن يصلح الباك الـ controller.

const guid = (suffix: number) => `00000000-0000-0000-0000-${String(suffix).padStart(12, '0')}`
const PAGE_SIZE = 20
const TRACKS = [
  { id: guid(301), name: 'البرمجة للأطفال' },
  { id: guid(302), name: 'اللغة الإنجليزية للأطفال' },
]
const NAMES = [
  'أساسيات البرمجة بلغة Python',
  'تصميم واجهات المستخدم',
  'الروبوت والإلكترونيات',
  'مدخل إلى تطوير الويب',
  'البرمجة بلغة Scratch',
  'تطوير الألعاب',
  'المحادثة الإنجليزية',
  'قواعد اللغة الإنجليزية',
]

interface MockCourse extends Omit<CourseRequest, 'courseName'> {
  id: string
  name: string
  registered: number
}

const pad = (value: number) => String(value).padStart(2, '0')
const localIso = (date: Date) =>
  `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}:00`
const shiftDays = (days: number, hour: number) => {
  const date = new Date()
  date.setDate(date.getDate() + days)
  date.setHours(hour, 0, 0, 0)
  return date
}

// 26 كورس: منتهية وجارية وقادمة، وبعضها ممتلئ، حتى تظهر صفحتان
const courses: MockCourse[] = Array.from({ length: 26 }, (_, index) => {
  const startOffset = -60 + index * 6
  const capacity = 10 + (index % 4) * 5
  const campaigns = campaignLookupItems()
  return {
    id: guid(9500 + index),
    name: `${NAMES[index % NAMES.length]} ${Math.floor(index / NAMES.length) + 1}`,
    startTime: localIso(shiftDays(startOffset, 16)),
    endTime: localIso(shiftDays(startOffset + 30, 18)),
    fees: 100 + (index % 5) * 25,
    trackId: TRACKS[index % TRACKS.length].id,
    campaignId: campaigns[index % Math.max(1, campaigns.length)]?.id ?? guid(1),
    maxCapacity: capacity,
    // الأحد+الثلاثاء، السبت+الاثنين+الأربعاء، الخميس فقط...
    days: [20, 42, 64, 4, 18][index % 5],
    whatsappGroupLink: `https://chat.whatsapp.com/Mock${index}`,
    registered: index % 3 === 0 ? capacity : index % capacity,
  }
})

function permissions(): { departmentName: string; roleName: string }[] {
  try {
    const session = JSON.parse(localStorage.getItem('crm-session') ?? 'null')
    return session?.state?.user?.permissions ?? []
  } catch {
    return []
  }
}
// GetCoursesPageQuery / GetDeatildCourseQuery: مدير الإدارة، مدير وموظف المبيعات
const canView = () =>
  permissions().some(
    (pair) =>
      pair.departmentName === 'المبيعات' ||
      (pair.departmentName === 'الإدارة' && pair.roleName === 'مدير'),
  )
// CreateCourseCommand / UpdateCourseCommand: مدير الإدارة أو مدير المبيعات
const canManage = () =>
  permissions().some(
    (pair) => pair.roleName === 'مدير' && ['الإدارة', 'المبيعات'].includes(pair.departmentName),
  )

const error = (status: number, message: string) =>
  HttpResponse.json({ status, message }, { status })

function validate(body: CourseRequest): string | null {
  const messages: string[] = []
  if (!body.courseName?.trim()) messages.push('اسم الكورس مطلوب')
  if (new Date(body.endTime) < new Date(body.startTime))
    messages.push('تاريخ انتهاء الكورس يجب أن يكون بعد تاريخ البدء')
  if (!(body.fees >= 0)) messages.push('رسوم الكورس يجب ألا تكون قيمة سالبة')
  if (!body.trackId) messages.push('يجب تحديد التراك')
  if (!body.campaignId) messages.push('يجب تحديد الحملة')
  if (!(body.maxCapacity > 0)) messages.push('الحد الأقصى لعدد الطلاب يجب أن يكون أكبر من صفر')
  if (!(body.days > 0)) messages.push('يجب تحديد يوم واحد على الأقل للكورس')
  if (!/^https:\/\/(chat\.whatsapp\.com|wa\.me)\//i.test(body.whatsappGroupLink ?? ''))
    messages.push('رابط مجموعة واتساب غير صالح')
  return messages.length ? messages.join(' ') : null
}

const duplicate = (body: CourseRequest) =>
  courses.some(
    (course) => course.name === body.courseName.trim() && course.campaignId === body.campaignId,
  )

const toDetails = (course: MockCourse) => ({
  courseId: course.id,
  name: course.name,
  startTime: course.startTime,
  endTime: course.endTime,
  trackDto: {
    id: course.trackId,
    trackName: TRACKS.find((track) => track.id === course.trackId)?.name ?? '',
  },
  campaignDto: {
    campaignId: course.campaignId,
    campaignName: campaignLookupItems().find((item) => item.id === course.campaignId)?.name ?? '',
  },
  // نفس الخطأ الإملائي في CourseDTO بالباك
  maxCapicity: course.maxCapacity,
  days: course.days,
  whatsappGroupLink: course.whatsappGroupLink,
  fees: course.fees,
  registeredStudentsCount: course.registered,
})

const fromBody = (body: CourseRequest) => ({
  name: body.courseName.trim(),
  startTime: body.startTime,
  endTime: body.endTime,
  fees: body.fees,
  trackId: body.trackId,
  campaignId: body.campaignId,
  maxCapacity: body.maxCapacity,
  days: body.days,
  whatsappGroupLink: body.whatsappGroupLink.trim(),
})

export const coursesHandlers = [
  http.get(`${env.apiUrl}/courses`, async ({ request }) => {
    await delay(300)
    if (!canView()) return error(403, 'ليس لديك صلاحية')
    const params = new URL(request.url).searchParams
    const get = (key: string) => params.get(key) ?? params.get(key[0].toUpperCase() + key.slice(1))
    const pageNumber = Math.max(1, Number(get('pageNumber')) || 1)
    const name = get('name')?.trim()
    const days = Number(get('days')) || 0
    const bool = (key: string) => (get(key) === null ? undefined : get(key) === 'true')
    const hasCapacity = bool('hasCapacity')
    const isFinished = bool('isFinished')
    const isGoingOn = bool('isGoingOn')
    const now = new Date()

    // نفس شروط CourseRepository.GetCoursesPageAsync
    const filtered = courses
      .filter((course) => !name || course.name.includes(name))
      .filter((course) => !days || (course.days & days) === course.days)
      .filter((course) => {
        if (isFinished === undefined) return true
        return isFinished ? now > new Date(course.endTime) : now < new Date(course.endTime)
      })
      .filter((course) => {
        if (isGoingOn === undefined) return true
        const going = now >= new Date(course.startTime) && now <= new Date(course.endTime)
        return isGoingOn ? going : !going
      })
      .filter((course) => {
        if (hasCapacity === undefined) return true
        return hasCapacity
          ? course.registered < course.maxCapacity
          : course.registered >= course.maxCapacity
      })
      .sort((a, b) => b.startTime.localeCompare(a.startTime))

    const start = (pageNumber - 1) * PAGE_SIZE
    const slice = filtered.slice(start, start + PAGE_SIZE)
    return HttpResponse.json({
      courseItems: slice.map((course) => ({
        id: course.id,
        name: course.name,
        startTime: course.startTime,
        endTime: course.endTime,
        days: course.days,
        fees: course.fees,
        whatsappGroupLink: course.whatsappGroupLink,
        maxCapacity: course.maxCapacity,
      })),
      page: { pageNumber, hasNextPage: filtered.length > start + PAGE_SIZE },
    })
  }),

  http.get(`${env.apiUrl}/courses/:courseId`, async ({ params }) => {
    await delay(250)
    if (!canView()) return error(403, 'ليس لديك صلاحية')
    const course = courses.find((item) => item.id === params.courseId)
    return course ? HttpResponse.json(toDetails(course)) : error(404, 'الكورس غير موجود')
  }),

  http.post(`${env.apiUrl}/courses`, async ({ request }) => {
    await delay(400)
    if (!canManage()) return error(403, 'ليس لديك صلاحية')
    const body = (await request.json()) as CourseRequest
    const invalid = validate(body)
    if (invalid) return error(400, invalid)
    if (duplicate(body)) return error(409, 'الكورس موجود مسبقا')
    const id = guid(9600 + courses.length)
    courses.unshift({ id, registered: 0, ...fromBody(body) })
    return HttpResponse.json(id, { status: 201 })
  }),

  http.put(`${env.apiUrl}/courses/:courseId`, async ({ params, request }) => {
    await delay(400)
    if (!canManage()) return error(403, 'ليس لديك صلاحية')
    const course = courses.find((item) => item.id === params.courseId)
    if (!course) return error(404, 'هذا الكورس غير موجود')
    const body = (await request.json()) as CourseRequest
    const invalid = validate(body)
    if (invalid) return error(400, invalid)
    // مثل الباك: التعديل لا يتحقق من تكرار الاسم
    Object.assign(course, fromBody(body))
    return new HttpResponse(null, { status: 204 })
  }),
]
