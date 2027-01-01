// عقود الباك: CoursesController (feature/courses/main).
// الأسماء كما يرسلها الباك حرفياً (camelCase من System.Text.Json).

/** GET /api/courses → CoursePageDto.courseItems[] (CourseItemDTO) */
export interface CourseListItemDto {
  id: string
  name: string
  startTime: string
  endTime: string
  days: number
  fees: number
  whatsappGroupLink: string
  maxCapacity: number
}

/** GET /api/courses → CoursePageDto. page = null في النسخة الحالية من الباك */
export interface CoursesPageDto {
  courseItems: CourseListItemDto[] | null
  page: { pageNumber: number; hasNextPage: boolean } | null
}

/** GET /api/courses/{id} → CourseDTO (الباك يكتب maxCapicity هنا بخطأ إملائي) */
export interface CourseDetailsDto {
  courseId: string
  name: string
  startTime: string
  endTime: string
  trackDto: { id: string; trackName: string } | null
  campaignDto: { campaignId: string; campaignName: string } | null
  maxCapicity?: number
  maxCapacity?: number
  days: number
  whatsappGroupLink: string
  fees: number
  registeredStudentsCount: number
}

/** POST /api/courses و PUT /api/courses/{id}: نفس الجسم (CreateCourseRequest / UpdateCourseRequest) */
export interface CourseRequest {
  courseName: string
  startTime: string
  endTime: string
  fees: number
  trackId: string
  campaignId: string
  maxCapacity: number
  days: number
  whatsappGroupLink: string
}

export interface CourseListItem {
  id: string
  name: string
  startTime: string
  endTime: string
  days: number
  fees: number
  whatsappGroupLink: string
  maxCapacity: number
}

export interface CourseDetails extends CourseListItem {
  trackId: string
  trackName: string
  campaignId: string
  campaignName: string
  registeredStudentsCount: number
}

/** حالة الكورس محسوبة من التواريخ (لا يوجد حقل حالة في الباك) */
export type CourseTimeStatus = 'upcoming' | 'ongoing' | 'finished'

/** فلاتر GET /api/courses (GetCoursesRequest). الحالة تتحول إلى IsGoingOn / IsFinished */
export interface CourseFilters {
  pageNumber: number
  name?: string
  days?: number
  status?: CourseTimeStatus
  hasCapacity?: boolean
}

export interface CoursesPage {
  items: CourseListItem[]
  page: { pageNumber: number; hasNextPage: boolean }
  /** الباك الحالي لا يقص الصفحة: يرجع 21 عنصراً ولا يرسل page */
  truncated: boolean
}
