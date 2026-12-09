import type { PageInfo } from '@/types/common'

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
  /** enum LeadStatus */
  leadStatus?: number
  /** Guids — الباك يطابق كل الوسوم المحددة (AND) */
  tagIds?: string[]
  studentName?: string
  contactName?: string
  phoneNumber?: string
}

/** جسم POST /api/contacts/{contactId}/notes */
export interface CreateNoteInput {
  text: string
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
  | 'StudentTags'
  | 'StudentCampaignLeads'
  | 'StudentEnrollments'
  | 'StudentPayments'

// StudentPayments غير مطلوب: لا نعرض المدفوعات ولا نجلبها من الباك
export const PROFILE_SECTIONS: readonly UnifiedProfileSection[] = [
  'ContactMainInfo',
  'ContactNotes',
  'ContactTags',
  'ContactStudents',
  'StudentTags',
  'StudentCampaignLeads',
  'StudentEnrollments',
] as const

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
}

/** StudentSectionDto */
export interface StudentSection {
  mainInfo?: StudentMainInfo
  tags?: ProfileTag[]
  campaignLeads?: StudentCampaignLead[]
  enrollments?: StudentEnrollment[]
}

/** GET /api/contacts/by-student/{studentId} — الملف الموحد لجهة التواصل والطالب */
export interface UnifiedProfile {
  contact?: ContactSection
  student?: StudentSection
}

/* ------------------------------------------------------------------
   View model لتصميم الملف الموحد القديم (سجل أقسام لكل طالب).
   يُبنى في الواجهة من UnifiedProfile، ويعيد نفس الشكل الذي كانت
   تستهلكه صفحة CustomerProfilePage قبل تغيير عقد الباك.
------------------------------------------------------------------- */

/** أقسام العرض المبنية من بيانات الباك الفعلية */
export type ProfileSectionKey = 'campaigns' | 'enrollments' | 'notes' | 'tags'

/** محمّل = توجد بيانات، فارغ = قسم متاح بلا سجلات، غير متاح = تعذّر جلب القسم */
export type ProfileSectionState = 'loaded' | 'empty' | 'unavailable'

export interface ProfileSectionRow {
  date?: string
  title: string
  description?: string
  meta?: string
}

export interface ContactProfileSection {
  key: ProfileSectionKey
  state: ProfileSectionState
  rows: ProfileSectionRow[]
}

export interface ContactProfileStudent {
  id: string
  name: string
  grade?: string
  sections: ContactProfileSection[]
}

export interface ContactProfile {
  /** معرّف جهة التواصل (وليس الطالب) — تُستخدم لإضافة الملاحظات */
  id: string
  name: string
  phoneNumber?: string
  createdByUserName?: string
  tags: ProfileTag[]
  students: ContactProfileStudent[]
}

