import type { PageInfo } from '@/types/common'

// الأشكال هنا مطابقة للباك الفعلي (IssuesController و DTOs في فرع feature/issue/main).
// المشكلة (Issue) لا تملك مسؤولاً بنفسها: المسؤول يأتي من المهمة المرتبطة بها (Task من نوع Issue).

/**
 * IssueStatus enum في الباك (Domain/Enums/IssueStatus).
 * الطلبات تُرسل الاسم الإنجليزي (JsonStringEnumConverter)،
 * أما الردود فتعيد الاسم العربي فقط في statusName (ToIssueStatusString).
 */
export const ISSUE_STATUSES = ['Open', 'InProgress', 'Resolved', 'Closed'] as const

export type IssueStatus = (typeof ISSUE_STATUSES)[number]

/** عنصر من issues في GET /api/issues (IssueDto). الحقول null تُحذف من الرد. */
export interface IssueListItemDto {
  id: string
  title: string | null
  /** الاسم العربي للحالة */
  statusName: string | null
  /** موعد نهاية المهمة المرتبطة؛ غير موجود إن لم تُربط مهمة */
  endTime?: string | null
  assignedToUserFullName?: string | null
}

/** GET /api/issues → IssuesPageDto */
export interface IssuesPageDto {
  page: PageInfo | null
  issues: IssueListItemDto[] | null
}

/** GET /api/issues/{id} → IssueDetailsDto. الحقول null تُحذف من الرد. */
export interface IssueDetailsDto {
  id: string
  title: string | null
  description?: string | null
  resolutionNote?: string | null
  statusName: string | null
  taskId?: string | null
  taskTitle?: string | null
  createdByUserId: string
  createdByUserName: string | null
  assignedToUserId?: string | null
  assignedToUserName?: string | null
}

/** جسم POST /api/issues و PUT /api/issues/{id}: العنوان والوصف فقط */
export interface IssueRequest {
  title: string
  description: string | null
}

/** شكل الواجهة بعد التطبيع: الحالة محوّلة إلى قيمة الـ enum */
export interface IssueListItem {
  id: string
  title: string
  /** null إذا أرسل الباك اسماً لا نعرفه */
  status: IssueStatus | null
  /** النص كما أرسله الباك، يُعرض إن لم نتعرف على الحالة */
  statusLabel: string
  endTime: string
  assignedToUserFullName: string
}

export interface IssueDetails {
  id: string
  title: string
  description: string
  resolutionNote: string
  status: IssueStatus | null
  statusLabel: string
  /** '' إن لم تُربط مهمة بالمشكلة بعد */
  taskId: string
  taskTitle: string
  createdByUserId: string
  createdByUserName: string
  assignedToUserId: string
  assignedToUserName: string
}

export interface IssuesPage {
  items: IssueListItem[]
  page: PageInfo
}

/**
 * GetIssuesRequest: كل الفلاتر اختيارية وتُجمع بـ AND.
 * الموظف (غير المدير) يجب أن يرسل معرّفه في assignedToUserId أو createdByUserId وإلا يرجع 403.
 */
export interface IssueFilters {
  pageNumber: number
  /** مطابقة جزئية (Contains) على العنوان */
  title?: string
  status?: IssueStatus
  /** YYYY-MM-DD: بداية المهمة المرتبطة >= هذا اليوم */
  startDate?: string
  /** YYYY-MM-DD: نهاية المهمة المرتبطة <= نهاية هذا اليوم */
  endDate?: string
  assignedToUserId?: string
  createdByUserId?: string
}
