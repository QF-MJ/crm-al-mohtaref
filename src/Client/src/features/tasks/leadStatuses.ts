import type { BadgeVariant } from '@/components/ui/badge'

// القيم مطابقة حرفياً لـ LeadStatus في الباك (origin/feature/task/change-lead-status).
// الباك يرسل الاسم العربي في الردود، ويستقبل اسم التعداد الإنجليزي في طلب PATCH.
export type LeadStatusValue =
  | 'New'
  | 'Contacting'
  | 'ContactFailed'
  | 'Responded'
  | 'FollowingUp'
  | 'FollowUpFailed'
  | 'Confirming'
  | 'Confirmed'
  | 'Assigning'
  | 'Assigned'
  | 'Interested'
  | 'WaitingForPayment'
  | 'ContactLater'
  | 'ThinkingTime'
  | 'TimeObjection'
  | 'NeedsDiscount'
  | 'NeedsInstallment'
  | 'NextCourse'

export interface LeadStatusOption {
  value: LeadStatusValue
  /** الاسم العربي كما يرسله الباك في LeadDto.Status */
  backendName: string
}

export const LEAD_STATUSES: readonly LeadStatusOption[] = [
  { value: 'New', backendName: 'جديد' },
  { value: 'Contacting', backendName: 'جاري التواصل' },
  { value: 'ContactFailed', backendName: 'فشل التواصل' },
  { value: 'Responded', backendName: 'تم الرد' },
  { value: 'FollowingUp', backendName: 'جاري المتابعة' },
  { value: 'FollowUpFailed', backendName: 'فشلت المتابعة' },
  { value: 'Confirming', backendName: 'قيد التثبيت' },
  { value: 'Confirmed', backendName: 'مثبّت' },
  { value: 'Assigning', backendName: 'قيد التسكين' },
  { value: 'Assigned', backendName: 'تم التسكين' },
  { value: 'Interested', backendName: 'مهتم' },
  { value: 'WaitingForPayment', backendName: 'بانتظار الدفع' },
  { value: 'ContactLater', backendName: 'تواصل لاحقاً' },
  { value: 'ThinkingTime', backendName: 'وقت للتفكير' },
  { value: 'TimeObjection', backendName: 'اعتراض الوقت' },
  { value: 'NeedsDiscount', backendName: 'يحتاج خصم' },
  { value: 'NeedsInstallment', backendName: 'يحتاج تقسيط' },
  { value: 'NextCourse', backendName: 'دورة قادمة' },
]

/** الحالة التي تؤهل الطالب للتسكين (AF-02) */
export const PLACEMENT_ELIGIBLE_STATUS: LeadStatusValue = 'Confirmed'

const normalize = (value: string) => value.trim().replace(/\s+/g, ' ')

export function leadStatusFromName(name: string | undefined): LeadStatusValue | undefined {
  if (!name) return undefined
  return LEAD_STATUSES.find((status) => normalize(status.backendName) === normalize(name))?.value
}

export const LEAD_STATUS_BADGE: Record<LeadStatusValue, BadgeVariant> = {
  New: 'neutral',
  Contacting: 'info',
  ContactFailed: 'danger',
  Responded: 'success',
  FollowingUp: 'info',
  FollowUpFailed: 'danger',
  Confirming: 'warning',
  Confirmed: 'success',
  Assigning: 'info',
  Assigned: 'success',
  Interested: 'success',
  WaitingForPayment: 'warning',
  ContactLater: 'warning',
  ThinkingTime: 'warning',
  TimeObjection: 'danger',
  NeedsDiscount: 'warning',
  NeedsInstallment: 'warning',
  NextCourse: 'neutral',
}

export function leadStatusBadgeVariant(statusName: string | undefined): BadgeVariant {
  const value = leadStatusFromName(statusName)
  return value ? LEAD_STATUS_BADGE[value] : 'neutral'
}
