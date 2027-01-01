import { http, HttpResponse, delay } from 'msw'
import { env } from '@/lib/env'
import type { CreateEnrollmentRequest } from '@/features/enrollments/types'
import { campaignLookupItems } from './campaigns.handlers'
import { addMockEnrollment, isMockStudentEnrolled } from './users.handlers'

const guid = (suffix: number) => `00000000-0000-0000-0000-${String(suffix).padStart(12, '0')}`

const COURSES = [
  { name: 'أساسيات البرمجة بلغة Python', startsInDays: 5 },
  { name: 'تصميم واجهات المستخدم', startsInDays: 12 },
  { name: 'الروبوت والإلكترونيات', startsInDays: 19 },
  { name: 'مدخل إلى تطوير الويب', startsInDays: 26 },
  { name: 'البرمجة بلغة Scratch', startsInDays: 33 },
  { name: 'تطوير الألعاب', startsInDays: 47 },
].map((course, index) => {
  const start = new Date()
  start.setDate(start.getDate() + course.startsInDays)
  const day = [start.getFullYear(), start.getMonth() + 1, start.getDate()]
    .map((part) => String(part).padStart(2, '0'))
    .join('-')
  return {
    // The first course matches the enrollment seeded for the first student
    courseId: guid(9400 + index),
    courseName: course.name,
    startTime: `${day}T16:00:00`,
  }
})

export const enrollmentsHandlers = [
  // The last campaign has no courses, to preview the empty state
  http.get(`${env.apiUrl}/lookups/campaigns/:campaignId/courses`, async ({ params }) => {
    await delay(300)
    return HttpResponse.json(params.campaignId === campaignLookupItems().at(-1)?.id ? [] : COURSES)
  }),

  http.post(`${env.apiUrl}/enrollment`, async ({ request }) => {
    await delay(400)
    const body = (await request.json()) as CreateEnrollmentRequest
    const course = COURSES.find((item) => item.courseId === body.courseId)
    if (!course) {
      return HttpResponse.json({ status: 400, message: 'الكورس مطلوب' }, { status: 400 })
    }
    if (isMockStudentEnrolled(body.studentId, body.courseId)) {
      return HttpResponse.json(
        { status: 409, message: 'تم تسجيل هذا الطالب في هذا الكورس مسبقا' },
        { status: 409 },
      )
    }
    const id = addMockEnrollment(body.studentId, course, body.payment)
    return HttpResponse.json(id, { status: 201 })
  }),
]
