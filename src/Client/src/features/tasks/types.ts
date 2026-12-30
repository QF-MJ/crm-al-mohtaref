import type { PageInfo } from '@/types/common'

// أشكال الرد مطابقة لـ DTOs في الباك (feature/task/update) وليس للـ yaml عند الاختلاف.
// القيم الفارغة لا تُرسل أصلاً (JsonIgnore WhenWritingNull)، لذلك الحقول الاختيارية بـ ?.

/** معرّف المهمة Guid */
export type TaskId = string

/** قيمة تعداد TaskStatus في الباك (تُرسل بالاسم عبر JsonStringEnumConverter) */
export type TaskStatusValue = 'Pending' | 'InProgress' | 'Completed' | 'Cancelled' | 'OnHold'

/** قيمة تعداد TaskType في الباك */
export type TaskTypeValue =
  'Normal' | 'Issue' | 'Campaign' | 'Contact' | 'Payment' | 'Placement' | 'SubTask'

/** TaskDto: عنصر في القائمة المسطّحة */
export interface TaskListItem {
  id: TaskId
  title: string
  /** الاسم العربي كما يرسله الباك (مثلاً "متابعة") */
  typeName: string
  /** الاسم العربي كما يرسله الباك (مثلاً "قيد التنفيذ") */
  statusName: string
  endTime: string
  assignedToUserFullName?: string
}

/** GroupContactDto */
export interface GroupContact {
  id: string
  fullName: string
  phoneNumber: string
}

/** GroupSubTaskDto */
export interface GroupSubTask {
  id: TaskId
  statusName: string
  contacts: GroupContact[]
}

/** TaskGroupDto: المهمة الأم (العنوان والمنفذ والحالة) ومهامها الفرعية */
export interface TaskGroup {
  title: string
  assignedToUserFullName?: string
  statusName?: string
  subTasks: GroupSubTask[]
}

/**
 * TasksPageDto. في الباك: groupBySubTask=false يرجّع tasks فقط،
 * و groupBySubTask=true يرجّع groupTasks فقط (المفتاح = معرّف المهمة الأم).
 */
export interface TasksPage {
  page?: PageInfo
  tasks?: TaskListItem[]
  groupTasks?: Record<TaskId, TaskGroup>
}

/**
 * GetTasksRequest. كل الحقول اختيارية في الباك، لكن الصلاحية (IsOwnerAsync) تتطلب أحدها:
 * منشئ = أنا، أو منفذ = أنا، أو منفذ من موظفي أقسامي، أو مدير الإدارة (يرى الكل).
 */
export interface TaskFilters {
  pageNumber: number
  title?: string
  type?: TaskTypeValue
  /** ISO */
  startTime?: string
  /** ISO */
  endTime?: string
  /** Guid: المنفذ */
  assignedToUserId?: string
  /** Guid: المنشئ */
  createdByUserId?: string
  /** Guid: قسم المنفذ (مدير القسم يرى كل مهام قسمه، ومدير الإدارة كل الأقسام) */
  departmentId?: string
  groupBySubTask: boolean
}

/** عنصر SubTasks في CreateTaskRequest: جهة اتصال وطلابها */
export interface CreateSubTaskInput {
  contactId: string
  studentIds: string[]
}

/** CreateTaskRequest (POST /api/tasks) */
export interface TaskCreateInput {
  title: string
  description?: string
  type: Exclude<TaskTypeValue, 'SubTask'>
  taskStatus: TaskStatusValue
  startTime: string
  endTime: string
  assignedToUserId: string
  parentTaskId?: string
  campaignId?: string
  issueId?: string
  subTasks?: CreateSubTaskInput[]
}

/** TaskTimeSlotRequestItem: فترة زمنية للتوزيع (الباك يقارن التاريخ فقط) */
export interface DistributeTimeSlot {
  startTime: string
  endTime: string
}

/**
 * DistributeContactsRequest (POST /api/tasks/distribute).
 * يستهدف كل العملاء المطابقين للفلاتر، ولا يرسل معرّفات العملاء.
 */
export interface DistributeContactsInput {
  title: string
  description?: string
  /** تواصل أو دفع فقط في الواجهة (التسكين غير متاح للتوزيع) */
  type: 'Contact' | 'Payment'
  contactsPerTask: number
  assignedToUserIds: string[]
  timeSlots: DistributeTimeSlot[]
  campaignId: string
  trackId?: string
  leadStatus?: string
  contactStatus?: string
  paymentStatus?: string
  tagIds?: string[]
}

/** DistributeContactsResult */
export interface DistributeContactsResult {
  totalDistributedContacts: number
  totalCreatedTasks: number
  totalCreatedSubTasks: number
  /** في الباك: السعة غير المستخدمة (موظفون × فترات × عملاء لكل مهمة − الموزَّعون) */
  remainingContactsCount: number
}

/** TaskSummaryDto: رد GET /tasks/by-campaign/{campaignId} */
export interface TaskSummary {
  id: TaskId
  title: string
}

/** TaskUserDto */
export interface TaskUser {
  id: string
  name: string
}

/** ParentTaskDto */
export interface ParentTask {
  id: TaskId
  title: string
  typeName: string
}

/** LeadDto: العميل المحتمل (CampaignLead) للطالب في الحملة */
export interface TaskLead {
  /** معرّف CampaignLead المستخدم في PATCH /campaigns/leads/{id}/status و /contact-status */
  id: string
  /** الاسم العربي لحالة العميل كما يرسله الباك */
  leadStatus: string
  /** الاسم العربي لحالة التواصل كما يرسله الباك */
  contactStatus?: string
}

/** TaskStudentDto */
export interface TaskStudent {
  studentId: string
  studentName: string
  lead?: TaskLead
}

/** TaskContactDto: جهة التواصل (ولي الأمر) وطلابها */
export interface TaskContact extends GroupContact {
  students?: TaskStudent[]
}

/** TaskSubTaskDto */
export interface TaskSubTask {
  id: TaskId
  statusName: string
  contacts: TaskContact[]
}

/** TaskDetailsDto */
export interface TaskDetail {
  id: TaskId
  title: string
  description?: string
  typeName: string
  statusName: string
  startTime: string
  endTime: string
  createdByUser: TaskUser
  assignedToUser?: TaskUser
  parentTask?: ParentTask
  subTasks?: TaskSubTask[]
  contacts?: TaskContact[]
}

/** UpdateTaskRequest كما في الكود (وليس statusName كما في الـ yaml) */
export interface TaskUpdateInput {
  title: string
  description?: string
  status: TaskStatusValue
  startTime: string
  endTime: string
  assignedToUserId: string
}
