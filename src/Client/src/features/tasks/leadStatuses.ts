import type { BadgeVariant } from '@/components/ui/badge'
import {
  contactStatusFromName,
  leadStatusFromName,
  type ContactStatusValue,
  type LeadStatusValue,
} from '@/lib/customerStatuses'

// القوائم نفسها في src/lib/customerStatuses.ts (مشتركة مع صفحة العملاء)،
// وهنا ألوان الشارات فقط.
export {
  CONTACT_STATUSES,
  LEAD_STATUSES,
  contactStatusFromName,
  leadStatusFromName,
  type ContactStatusValue,
  type LeadStatusValue,
} from '@/lib/customerStatuses'

/** الحالة التي تؤهل الطالب للتسكين */
export const PLACEMENT_ELIGIBLE_STATUS: LeadStatusValue = 'Confirmed'

export const LEAD_STATUS_BADGE: Record<LeadStatusValue, BadgeVariant> = {
  New: 'neutral',
  Interested: 'success',
  ThinkingTime: 'warning',
  Negotiating: 'info',
  TrialTaken: 'info',
  Declined: 'danger',
  Confirmed: 'success',
  Assigned: 'success',
  WrongNumber: 'danger',
  NextCourse: 'neutral',
  WhatsAppDetails: 'info',
}

export const CONTACT_STATUS_BADGE: Record<ContactStatusValue, BadgeVariant> = {
  None: 'neutral',
  NoAnswer: 'danger',
  Contacted: 'success',
  CallLater: 'warning',
  Contacting: 'info',
}

export function leadStatusBadgeVariant(statusName: string | undefined): BadgeVariant {
  const value = leadStatusFromName(statusName)
  return value ? LEAD_STATUS_BADGE[value] : 'neutral'
}

export function contactStatusBadgeVariant(statusName: string | undefined): BadgeVariant {
  const value = contactStatusFromName(statusName)
  return value ? CONTACT_STATUS_BADGE[value] : 'neutral'
}
