import type { BadgeVariant } from '@/components/ui/badge'

// قيم ContactStatus في الباك (Domain/Enums/ContactStatus.cs):
// None = 1, NoAnswer = 2, Contacted = 3, CallLater = 4, Contacting = 5.
// الطلب PATCH /campaigns/leads/{id}/contact-status يستقبل اسم التعداد عبر JsonStringEnumConverter.
export type ContactStatusValue = 'None' | 'NoAnswer' | 'Contacted' | 'CallLater' | 'Contacting'

export interface ContactStatusOption {
  value: ContactStatusValue
  code: number
  /** التسمية العربية كما يرجعها ToContactStatusString في الباك */
  backendName: string
}

export const CONTACT_STATUSES: readonly ContactStatusOption[] = [
  { value: 'None', code: 1, backendName: 'لا يوجد' },
  { value: 'NoAnswer', code: 2, backendName: 'لم يرد' },
  { value: 'Contacted', code: 3, backendName: 'تم التواصل' },
  { value: 'CallLater', code: 4, backendName: 'اتصال لاحقاً' },
  { value: 'Contacting', code: 5, backendName: 'قيد التواصل' },
]

// «قيد التواصل» (Contacting) لا تُعرض كخيار يدوي في القوائم، لكنها تبقى مقروءة للشارة إن كانت محفوظة في الباك.
export const SELECTABLE_CONTACT_STATUSES: readonly ContactStatusOption[] = CONTACT_STATUSES.filter(
  (status) => status.value !== 'Contacting',
)

export const CONTACT_STATUS_BADGE: Record<ContactStatusValue, BadgeVariant> = {
  None: 'neutral',
  NoAnswer: 'danger',
  Contacted: 'success',
  CallLater: 'warning',
  Contacting: 'info',
}

const normalize = (value: string) => value.trim().replace(/\s+/g, ' ')

/** يقبل اسم التعداد ("NoAnswer") أو النص العربي ("لم يرد") أو الرقم (2) */
export function contactStatusFromValue(
  value: string | number | undefined,
): ContactStatusValue | undefined {
  if (value === undefined || value === null || value === '') return undefined
  const raw = normalize(String(value))
  return CONTACT_STATUSES.find(
    (status) => status.value === raw || status.backendName === raw || String(status.code) === raw,
  )?.value
}

export function contactStatusBadgeVariant(value: string | number | undefined): BadgeVariant {
  const status = contactStatusFromValue(value)
  return status ? CONTACT_STATUS_BADGE[status] : 'neutral'
}

/**
 * LeadDto في الباك (TaskRepository) يرجع حالياً { id, status } فقط دون contactStatus.
 * نحتفظ بآخر قيمة حالة تواصل معروفة لكل leadId ليبقى ما حفظه المستخدم ظاهراً
 * عند إعادة جلب تفاصيل المهمة، ونستبدله دائماً بقيمة السيرفر متى أرسلها.
 */
const knownContactStatuses = new Map<string, ContactStatusValue>()

export function rememberContactStatus(leadId: string, status: ContactStatusValue) {
  knownContactStatuses.set(leadId.toLowerCase(), status)
}

export function recallContactStatus(leadId: string): ContactStatusValue | undefined {
  return knownContactStatuses.get(leadId.toLowerCase())
}
