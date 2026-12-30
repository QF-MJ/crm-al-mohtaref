import { api } from '@/api/client'
import type {
  ContactCustomerServiceOverview,
  ContactMainInfo,
  ContactOverview,
  ContactSalesOverview,
  ContactNote,
  ContactSection,
  ContactStudent,
  ProfileTag,
  StudentCampaignLead,
  StudentEnrollment,
  StudentMainInfo,
  StudentPayment,
  StudentSection,
  UnifiedProfile,
} from '../types'
import type { UnifiedProfileSection } from '../types'

/** الملف الموحد يُطلب بمعرّف جهة الاتصال أو بمعرّف الطالب (واحد فقط، GetContactQueryValidator) */
export type ProfileTarget = { contactId: string; studentId?: never } | { studentId: string; contactId?: never }

/**
 * GET /api/contacts/profile?ContactId|StudentId&Sections=...
 * أقسام الطالب (Student*) تتطلب StudentId، والباك يرفض الطلب كله (403) إذا كان أحد الأقسام غير مسموح.
 */
export function getContactProfile(
  target: ProfileTarget,
  sections: readonly UnifiedProfileSection[],
  signal?: AbortSignal,
) {
  return api
    .get<UnifiedProfile>('/contacts/profile', {
      // مفاتيح متكررة: Sections=ContactNotes&Sections=StudentTags
      params: { ContactId: target.contactId, StudentId: target.studentId, Sections: sections },
      paramsSerializer: { indexes: null },
      signal,
    })
    .then((response) => normalizeProfile(response.data))
}

// الباك قد يحذف الحقول غير المطلوبة أو غير المسموحة (JsonIgnore)؛
// normalization يضمن شكلاً واحداً آمناً للواجهة ويتجاهل أي قيم غير متوقعة.
function normalizeProfile(data: UnifiedProfile | undefined): UnifiedProfile {
  return {
    contact: data?.contact ? normalizeContactSection(data.contact) : undefined,
    student: data?.student ? normalizeStudentSection(data.student) : undefined,
  }
}

function normalizeContactSection(section: ContactSection): ContactSection {
  return {
    mainInfo: section.mainInfo ? normalizeMainInfo(section.mainInfo) : undefined,
    notes: Array.isArray(section.notes)
      ? section.notes.map(normalizeNote).filter((note) => note.text)
      : undefined,
    tags: normalizeTags(section.tags),
    students: Array.isArray(section.students)
      ? section.students.map(normalizeStudentItem).filter((student) => student.id)
      : undefined,
    overview: section.overview ? normalizeOverview(section.overview) : undefined,
    tasks: Array.isArray(section.tasks)
      ? section.tasks.map((task) => ({
          id: String(task.id ?? ''),
          title: text(task.title) ?? '',
          type: text(task.type) ?? '',
          status: text(task.status) ?? '',
        }))
      : undefined,
    customerService: Array.isArray(section.customerService)
      ? section.customerService.map((issue) => ({
          id: String(issue.id ?? ''),
          title: text(issue.title) ?? '',
        }))
      : undefined,
  }
}

// الأرقام والنسب كما يحسبها الباك؛ أي قيمة غير رقمية تصبح 0
function numbers<T extends object>(source: T | undefined): T | undefined {
  if (!source) return undefined
  return Object.fromEntries(
    Object.entries(source).map(([key, value]) => [key, Number(value) || 0]),
  ) as T
}

function normalizeOverview(overview: ContactOverview): ContactOverview {
  return {
    sales: numbers<ContactSalesOverview>(overview.sales),
    customerService: numbers<ContactCustomerServiceOverview>(overview.customerService),
  }
}

function normalizeStudentSection(section: StudentSection): StudentSection {
  return {
    mainInfo: section.mainInfo ? normalizeStudentMainInfo(section.mainInfo) : undefined,
    tags: normalizeTags(section.tags),
    campaignLeads: Array.isArray(section.campaignLeads)
      ? section.campaignLeads.map(normalizeCampaignLead).filter((lead) => lead.id)
      : undefined,
    enrollments: Array.isArray(section.enrollments)
      ? section.enrollments.map(normalizeEnrollment).filter((enrollment) => enrollment.id)
      : undefined,
  }
}

function normalizeMainInfo(info: ContactMainInfo): ContactMainInfo {
  return {
    id: String(info.id ?? ''),
    fullName: text(info.fullName) ?? '',
    phoneNumber: text(info.phoneNumber),
    createdByUserName: text(info.createdByUserName),
  }
}

function normalizeStudentMainInfo(info: StudentMainInfo): StudentMainInfo {
  return {
    id: String(info.id ?? ''),
    fullName: text(info.fullName) ?? '',
    createdByUserName: text(info.createdByUserName),
  }
}

function normalizeNote(note: ContactNote): ContactNote {
  return {
    id: String(note.id ?? ''),
    text: text(note.text) ?? '',
    source: note.source === 'Contact' || note.source === 'User' ? note.source : undefined,
    createdByUserName: text(note.createdByUserName),
  }
}

function normalizeStudentItem(student: ContactStudent): ContactStudent {
  return {
    id: String(student.id ?? ''),
    name: text(student.name) ?? '',
  }
}

function normalizeTags(tags: ProfileTag[] | undefined): ProfileTag[] | undefined {
  if (!Array.isArray(tags)) return undefined
  return tags
    .map((tag) => ({ id: String(tag.id ?? ''), name: text(tag.name) ?? '' }))
    .filter((tag) => tag.id && tag.name)
}

function normalizeCampaignLead(lead: StudentCampaignLead): StudentCampaignLead {
  return {
    id: String(lead.id ?? ''),
    campaignTitle: text(lead.campaignTitle) ?? '',
    leadStatus: text(lead.leadStatus) ?? '',
  }
}

function normalizeEnrollment(enrollment: StudentEnrollment): StudentEnrollment {
  return {
    id: String(enrollment.id ?? ''),
    courseId: String(enrollment.courseId ?? ''),
    courseName: text(enrollment.courseName) ?? '',
    payments: Array.isArray(enrollment.payments)
      ? enrollment.payments.map(normalizePayment).filter((payment) => payment.id)
      : undefined,
    totalPayment: optionalNumber(enrollment.totalPayment),
    createdByUserName: text(enrollment.createdByUserName),
  }
}

function normalizePayment(payment: StudentPayment): StudentPayment {
  return {
    id: String(payment.id ?? ''),
    amount: Number(payment.amount) || 0,
    createdByUserName: text(payment.createdByUserName),
    receiptUrl: text(payment.receiptUrl),
  }
}

function text(value: unknown): string | undefined {
  const result = typeof value === 'string' || typeof value === 'number' ? String(value).trim() : ''
  return result || undefined
}

function optionalNumber(value: unknown): number | undefined {
  if (value === null || value === undefined || value === '') return undefined
  const result = Number(value)
  return Number.isFinite(result) ? result : undefined
}
