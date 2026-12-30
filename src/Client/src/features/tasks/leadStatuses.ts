import type { TFunction } from 'i18next'
import type { BadgeVariant } from '@/components/ui/badge'

// Mirrors the backend LeadStatus enum: responses carry backendName, requests carry value.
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
  backendName: string
}

export const LEAD_STATUSES: readonly LeadStatusOption[] = [
  // The backend has no Arabic name for New and sends the enum name
  { value: 'New', backendName: 'New' },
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

/** الحالة التي تؤهل الطالب للتسكين (AF-02) */
export const PLACEMENT_ELIGIBLE_STATUS: LeadStatusValue = 'Confirmed'

const normalize = (value: string) => value.trim().replace(/\s+/g, ' ')

export function leadStatusFromName(name: string | undefined): LeadStatusValue | undefined {
  if (!name) return undefined
  const target = normalize(name)
  return LEAD_STATUSES.find(
    (status) => normalize(status.backendName) === target || status.value === target,
  )?.value
}

/** Translated label for a status name sent by the backend; unknown names are shown as is */
export function leadStatusLabel(name: string | undefined, t: TFunction): string {
  const value = leadStatusFromName(name)
  return value ? t(`tasks.leadStatus.${value}`) : (name ?? '')
}

export const LEAD_STATUS_BADGE: Record<LeadStatusValue, BadgeVariant> = {
  New: 'neutral',
  Interested: 'success',
  ThinkingTime: 'warning',
  Negotiating: 'info',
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
