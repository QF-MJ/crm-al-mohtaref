import type { BadgeVariant } from '@/components/ui/badge'

// القيم مطابقة حرفياً لـ LeadStatus في الباك (commit cac4704 على فرع change-lead-status).
// الباك يرسل الاسم العربي في الردود عبر ToLeadStatusString، ويستقبل اسم التعداد الإنجليزي في طلب PATCH.
// ملاحظة: ToLeadStatusString في الباك لا يشمل New، فيرجعها كنص "New" — لذا نقبل الاسمين.
export type LeadStatusValue =
  | 'New'
  | 'Interested'
  | 'ThinkingTime'
  | 'Negotiating'
  | 'TrialTaken'
  | 'Declined'
  | 'Confirmed'
  | 'Assigned'
  | 'Paid'
  | 'WrongNumber'
  | 'NextCourse'
  | 'WhatsAppDetails'

export interface LeadStatusOption {
  value: LeadStatusValue
  /** الاسم العربي كما يرسله الباك في LeadDto.Status (عبر ToLeadStatusString) */
  backendName: string
}

export const LEAD_STATUSES: readonly LeadStatusOption[] = [
  { value: 'New', backendName: 'جديد' },
  { value: 'Interested', backendName: 'مهتم' },
  { value: 'ThinkingTime', backendName: 'طلب وقت للتفكير' },
  { value: 'Negotiating', backendName: 'قيد التفاوض' },
  { value: 'TrialTaken', backendName: 'أخذ تجربة' },
  { value: 'Declined', backendName: 'اعتذار مطلق' },
  { value: 'Confirmed', backendName: 'تم التثبيت' },
  { value: 'Assigned', backendName: 'تم التسكين' },
  { value: 'Paid', backendName: 'تم الدفع' },
  { value: 'WrongNumber', backendName: 'رقم خاطئ' },
  { value: 'NextCourse', backendName: 'دورة أخرى' },
  { value: 'WhatsAppDetails', backendName: 'تفاصيل واتس' },
]

/** الحالة التي تؤهل الطالب للتسكين */
export const PLACEMENT_ELIGIBLE_STATUS: LeadStatusValue = 'Confirmed'

const normalize = (value: string) => value.trim().replace(/\s+/g, ' ')

export function leadStatusFromName(name: string | undefined): LeadStatusValue | undefined {
  if (!name) return undefined
  const target = normalize(name)
  return LEAD_STATUSES.find(
    (status) =>
      status.value === target ||
      normalize(status.backendName) === target,
  )?.value
}

export const LEAD_STATUS_BADGE: Record<LeadStatusValue, BadgeVariant> = {
  New: 'info',
  Interested: 'success',
  ThinkingTime: 'warning',
  Negotiating: 'warning',
  TrialTaken: 'info',
  Declined: 'danger',
  Confirmed: 'success',
  Assigned: 'success',
  Paid: 'success',
  WrongNumber: 'danger',
  NextCourse: 'neutral',
  WhatsAppDetails: 'info',
}

export function leadStatusBadgeVariant(statusName: string | undefined): BadgeVariant {
  const value = leadStatusFromName(statusName)
  return value ? LEAD_STATUS_BADGE[value] : 'neutral'
}
