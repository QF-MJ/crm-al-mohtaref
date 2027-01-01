import type { PageInfo } from '@/types/common'
import type {
  ContactStatusValue,
  LeadStatusValue,
  PaymentStatusValue,
} from '@/lib/customerStatuses'

/** عنصر StudentDto: معرّف Guid واسم الطالب */
export interface ContactStudent {
  id: string
  name: string
}

/** عنصر ContactItemDto كما يعيده GET /api/contacts */
export interface Contact {
  id: string
  name: string
  students: ContactStudent[]
}

export interface ContactsPage {
  items: Contact[]
  page?: PageInfo
}

export interface ContactFilters {
  pageNumber: number
  /** Guid */
  campaignId?: string
  /** Guid */
  trackId?: string
  /** enum LeadStatus (بالاسم الإنجليزي) */
  leadStatus?: LeadStatusValue
  /** enum ContactStatus */
  contactStatus?: ContactStatusValue
  /** enum PaymentStatus */
  paymentStatus?: PaymentStatusValue
  /** Guids — الباك يطابق كل الوسوم المحددة (AND) */
  tagIds?: string[]
  studentName?: string
  contactName?: string
  phoneNumber?: string
}

/** جسم POST /api/contacts/{contactId}/notes */
export interface CreateNoteInput {
  text: string
  source: NoteSource
}

/** Body of POST /api/enrollment/{enrollmentId}/payments */
export interface CreatePaymentInput {
  amountPaid: number
  receiptUrl?: string
}

/** جسم PUT /api/students/{studentId} */
export interface UpdateStudentInput {
  fullName: string
  tagIds?: string[]
}

/**
 * جسم PUT /api/contacts/{contactId}
 * ملاحظة: عقد الباك لتعديل جهة التواصل لم يُطلق بعد؛ الحقول هنا هي الحد
 * الأدنى المتوقع (اسم جهة التواصل + الهاتف + الوسوم) ومجمّعة في api واحدة
 * حتى يسهل تبديلها عند وصول العقد النهائي.
 */
export interface UpdateContactInput {
  fullName: string
  phoneNumber: string
  tagIds: string[]
}

/**
 * أقسام الملف الموحد المطابقة حرفياً لتعداد UnifiedProfileSection في الباك.
 * تُرسل كـ ?sections=ContactMainInfo&sections=ContactNotes... إلى
 * GET /api/contacts/by-student/{studentId}
 */
export type UnifiedProfileSection =
  | 'ContactMainInfo'
  | 'ContactNotes'
  | 'ContactTags'
  | 'ContactStudents'
  | 'ContactSalesOverview'
  | 'ContactCustomerServiceOverview'
  | 'ContactCustomerService'
  | 'ContactTasks'
  | 'StudentTags'
  | 'StudentCampaignLeads'
  | 'StudentEnrollments'
  | 'StudentPayments'

/** NoteSource في الباك: User = ملاحظة الموظف، Contact = كلام العميل نفسه */
export type NoteSource = 'User' | 'Contact'

/** ContactSalesOverviewDto */
export interface ContactSalesOverview {
  studentsCount: number
  enrolledStudentsCount: number
  enrolledStudentsPercentage: number
  campaignLeadsCount: number
  enrollmentsCount: number
  paymentsCount: number
  totalPaidAmount: number
  tasksCount: number
  completedTasksCount: number
  pendingTasksCount: number
  inProgressTasksCount: number
  overdueTasksCount: number
  completedTasksPercentage: number
  overdueTasksPercentage: number
}

/** ContactCustomerServiceOverviewDto */
export interface ContactCustomerServiceOverview {
  issuesCount: number
  openIssuesCount: number
  inProgressIssuesCount: number
  resolvedIssuesCount: number
  closedIssuesCount: number
  resolvedIssuesPercentage: number
  openIssuesPercentage: number
  customerServiceManagerEscalationsCount: number
  administrationEscalationsCount: number
  escalatedIssuesPercentage: number
}

/** ContactOverviewDto */
export interface ContactOverview {
  sales?: ContactSalesOverview
  customerService?: ContactCustomerServiceOverview
}

/** ContactTaskItemDto: النوع والحالة بالاسم العربي كما يرسلها الباك */
export interface ContactTaskItem {
  id: string
  title: string
  type: string
  status: string
}

/** ContactCustomerServiceDto: مشكلة مرتبطة بجهة الاتصال */
export interface ContactIssueItem {
  id: string
  title: string
}


/** وسم عام (TagLookupDto) يُستخدم لجهة التواصل والطالب */
export interface ProfileTag {
  id: string
  name: string
}

/** ContactMainInfoDto */
export interface ContactMainInfo {
  id: string
  fullName: string
  phoneNumber?: string
  createdByUserName?: string
}

/** ContactNoteDto */
export interface ContactNote {
  id: string
  text: string
  source?: NoteSource
  createdByUserName?: string
}

/** StudentDto داخل قسم الطالب (معرّف الابن نفسه) */
export interface StudentMainInfo {
  id: string
  fullName: string
  createdByUserName?: string
}

/** StudentCampaignLeadDto — leadStatus يصل كنص عربي جاهز من الباك */
export interface StudentCampaignLead {
  id: string
  campaignTitle: string
  leadStatus: string
}

/** StudentPaymentDto */
export interface StudentPayment {
  id: string
  amount: number
  createdByUserName?: string
  receiptUrl?: string
}

/** StudentEnrollmentDto */
export interface StudentEnrollment {
  id: string
  courseId: string
  courseName: string
  payments?: StudentPayment[]
  totalPayment?: number
  createdByUserName?: string
}

/** ContactSectionDto — كل الحقول اختيارية حسب الأقسام المطلوبة وصلاحية المستخدم */
export interface ContactSection {
  mainInfo?: ContactMainInfo
  notes?: ContactNote[]
  tags?: ProfileTag[]
  students?: ContactStudent[]
  overview?: ContactOverview
  tasks?: ContactTaskItem[]
  customerService?: ContactIssueItem[]
}

/** StudentSectionDto */
export interface StudentSection {
  mainInfo?: StudentMainInfo
  tags?: ProfileTag[]
  campaignLeads?: StudentCampaignLead[]
  enrollments?: StudentEnrollment[]
}

/** GET /api/contacts/profile — الملف الموحد لجهة التواصل والطالب */
export interface UnifiedProfile {
  contact?: ContactSection
  student?: StudentSection
}
