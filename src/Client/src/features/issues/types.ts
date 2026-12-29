import type { PageInfo } from '@/types/common'

// الأشكال هنا مطابقة للباك الفعلي (IssuesController و DTOs في فرع feature/issue/main، تحديث 23/12).
// المشكلة (Issue) لا تملك مسؤولاً بنفسها: المسؤول يأتي من المهمة المرتبطة بها (Task من نوع Issue)،
// والمهمة تُنشأ تلقائياً مع المشكلة. الـ enums تُرسل وتُستقبل بالاسم الإنجليزي (JsonStringEnumConverter).

/** IssueStatus enum في الباك (Domain/Enums/IssueStatus) */
export const ISSUE_STATUSES = ['Open', 'InProgress', 'Resolved', 'Closed'] as const
export type IssueStatus = (typeof ISSUE_STATUSES)[number]

/** IssueType enum في الباك (Domain/Enums/IssueType) */
export const ISSUE_TYPES = [
  'Course',
  'Group',
  'Instructor',
  'Session',
  'Subscription',
  'Payment',
  'Student',
] as const
export type IssueType = (typeof ISSUE_TYPES)[number]

/** IssueEscalationLevel enum في الباك (Domain/Enums/IssueEscalationLevel) */
export const ESCALATION_LEVELS = ['None', 'CustomerServiceManager', 'Administration'] as const
export type EscalationLevel = (typeof ESCALATION_LEVELS)[number]

/** عنصر من issues في GET /api/issues (IssueDto). الحقول null تُحذف من الرد. */
export interface IssueListItemDto {
  id: string
  title: string | null
  /** الاسم العربي للحالة */
  statusName: string | null
  status: IssueStatus | null
  /** موعد نهاية المهمة المرتبطة */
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
  status: IssueStatus | null
  typeName: string | null
  type: IssueType | null
  escalationLevelName: string | null
  escalationLevel: EscalationLevel | null
  taskId?: string | null
  taskTitle?: string | null
  createdByUserId: string
  createdByUserName: string | null
  assignedToUserId?: string | null
  assignedToUserName?: string | null
}

/** عميل واحد في المهمة المرتبطة (CreateSubTaskItemCommand): طالب واحد بالضبط في مهام المشاكل */
export interface IssueSubTaskRequest {
  contactId: string
  studentIds: string[]
}

/** جسم POST /api/issues (CreateIssueRequest) */
export interface CreateIssueRequest {
  title: string
  description: string | null
  issueType: IssueType
  startTime: string
  endTime: string
  assignedToUserId: string
  subTasks: IssueSubTaskRequest[] | null
}

/** جسم PUT /api/issues/{id} (UpdateIssueRequest): العنوان والوصف فقط، النوع لا يتغير */
export interface UpdateIssueRequest {
  title: string
  description: string | null
}

/** شكل الواجهة بعد التطبيع */
export interface IssueListItem {
  id: string
  title: string
  /** null إذا أرسل الباك قيمة لا نعرفها */
  status: IssueStatus | null
  /** النص العربي كما أرسله الباك، يُعرض إن لم نتعرف على الحالة */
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
  type: IssueType | null
  typeLabel: string
  escalationLevel: EscalationLevel | null
  escalationLabel: string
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
  issueType?: IssueType
  escalationLevel?: EscalationLevel
  /** مطابقة جزئية على اسم جهة الاتصال في المهام الفرعية */
  contactName?: string
  /** YYYY-MM-DD: بداية المهمة المرتبطة >= هذا اليوم */
  startDate?: string
  /** YYYY-MM-DD: نهاية المهمة المرتبطة <= نهاية هذا اليوم */
  endDate?: string
  assignedToUserId?: string
  createdByUserId?: string
}
