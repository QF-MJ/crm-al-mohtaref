import { api } from '@/api/client'
import type {
  ContactMainInfo,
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

/** GET /api/contacts/by-student/{studentId} — الملف الموحد لجهة التواصل والطالب */
export function getContactProfile(
  studentId: string,
  sections: readonly UnifiedProfileSection[],
  signal?: AbortSignal,
) {
  return api
    .get<UnifiedProfile>(`/contacts/by-student/${encodeURIComponent(studentId)}`, {
      // مفاتيح متكررة: sections=ContactNotes&sections=StudentTags
      params: { sections },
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
    ...(text(lead.contactStatus) ? { contactStatus: text(lead.contactStatus) } : {}),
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
