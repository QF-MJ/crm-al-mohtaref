import { api } from '@/api/client'
import type {
  CourseDetails,
  CourseDetailsDto,
  CourseFilters,
  CourseListItem,
  CourseListItemDto,
  CourseRequest,
  CoursesPage,
  CoursesPageDto,
} from '../types'

/** PaginationSettings.PageSize في الباك */
export const COURSES_PAGE_SIZE = 20

// GET /api/courses?PageNumber&Name&Days&HasCapacity&IsFinished&IsGoingOn → CoursePageDto
// مدير الإدارة، مدير وموظف المبيعات.
export function getCourses(filters: CourseFilters, signal?: AbortSignal) {
  return api
    .get<CoursesPageDto>('/courses', { params: toQueryParams(filters), signal })
    .then((response): CoursesPage => {
      const data = response.data
      const all = Array.isArray(data?.courseItems) ? data.courseItems.map(toListItem) : []
      // الباك الحالي يجلب PageSize + 1 ولا يقصها ولا يرسل page: نعرض أول 20 ونعتبر أن هناك المزيد
      const truncated = !data?.page && all.length > COURSES_PAGE_SIZE
      return {
        items: truncated ? all.slice(0, COURSES_PAGE_SIZE) : all,
        page: {
          pageNumber: data?.page?.pageNumber ?? filters.pageNumber,
          hasNextPage: Boolean(data?.page?.hasNextPage),
        },
        truncated,
      }
    })
}

// GET /api/courses/{id} → CourseDTO. 404 "الكورس غير موجود"
export function getCourse(courseId: string, signal?: AbortSignal) {
  return api
    .get<CourseDetailsDto>(`/courses/${encodeURIComponent(courseId)}`, { signal })
    .then((response) => toDetails(response.data))
}

// POST /api/courses → 201 + معرّف الكورس. مدير الإدارة أو مدير المبيعات.
// 409 "الكورس موجود مسبقا" إذا تكرر الاسم داخل نفس الحملة
export function createCourse(body: CourseRequest) {
  return api.post<string>('/courses', body).then((response) => String(response.data))
}

// PUT /api/courses/{id} → 204. نفس الصلاحية والتحقق
export function updateCourse(courseId: string, body: CourseRequest) {
  return api.put<void>(`/courses/${encodeURIComponent(courseId)}`, body).then(() => undefined)
}

// الحالة تتحول إلى IsGoingOn / IsFinished كما يفهمها CourseRepository:
// قادم = ليس جارياً وليس منتهياً
function toQueryParams(filters: CourseFilters) {
  const status = filters.status
  return {
    pageNumber: filters.pageNumber,
    name: filters.name || undefined,
    days: filters.days || undefined,
    hasCapacity: filters.hasCapacity,
    isGoingOn: status === 'ongoing' ? true : status === 'upcoming' ? false : undefined,
    isFinished: status === 'finished' ? true : status === 'upcoming' ? false : undefined,
  }
}

const toNumber = (value: unknown) =>
  typeof value === 'number' && Number.isFinite(value) ? value : 0

function toListItem(dto: CourseListItemDto): CourseListItem {
  return {
    id: String(dto?.id ?? ''),
    name: dto?.name?.trim() ?? '',
    startTime: dto?.startTime ?? '',
    endTime: dto?.endTime ?? '',
    days: toNumber(dto?.days),
    fees: toNumber(dto?.fees),
    whatsappGroupLink: dto?.whatsappGroupLink?.trim() ?? '',
    maxCapacity: toNumber(dto?.maxCapacity),
  }
}

function toDetails(dto: CourseDetailsDto): CourseDetails {
  return {
    id: String(dto?.courseId ?? ''),
    name: dto?.name?.trim() ?? '',
    startTime: dto?.startTime ?? '',
    endTime: dto?.endTime ?? '',
    days: toNumber(dto?.days),
    fees: toNumber(dto?.fees),
    whatsappGroupLink: dto?.whatsappGroupLink?.trim() ?? '',
    // الباك يرسل maxCapicity في التفاصيل؛ نقبل الاسم الصحيح أيضاً إن تم تصحيحه
    maxCapacity: toNumber(dto?.maxCapacity ?? dto?.maxCapicity),
    trackId: dto?.trackDto?.id ? String(dto.trackDto.id) : '',
    trackName: dto?.trackDto?.trackName?.trim() ?? '',
    campaignId: dto?.campaignDto?.campaignId ? String(dto.campaignDto.campaignId) : '',
    campaignName: dto?.campaignDto?.campaignName?.trim() ?? '',
    registeredStudentsCount: toNumber(dto?.registeredStudentsCount),
  }
}
