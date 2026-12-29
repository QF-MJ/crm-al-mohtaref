export type LeadStatusValue =
  | 1
  | 2
  | 3
  | 4
  | 5
  | 6
  | 7
  | 8
  | 9
  | 10
  | 11
  | 12

export interface LeadStatusOption {
  value: LeadStatusValue
  label: string
}

// حالات العميل ثابتة (enum LeadStatus) ومطابقة للترقيم والتسميات الجديدة في الباك.
export const LEAD_STATUSES: readonly LeadStatusOption[] = [
  { value: 1, label: 'جديد' },
  { value: 2, label: 'مهتم' },
  { value: 3, label: 'طلب وقت للتفكير' },
  { value: 4, label: 'قيد التفاوض' },
  { value: 5, label: 'أخذ تجربة' },
  { value: 6, label: 'اعتذار مطلق' },
  { value: 7, label: 'تم التثبيت' },
  { value: 8, label: 'تم التسكين' },
  { value: 9, label: 'تم الدفع' },
  { value: 10, label: 'رقم خاطئ' },
  { value: 11, label: 'دورة أخرى' },
  { value: 12, label: 'تفاصيل واتس' },
] as const

export const LEAD_STATUS_OPTIONS = LEAD_STATUSES.map((status) => ({
  value: String(status.value),
  label: status.label,
}))

export function leadStatusLabel(value: number | string | undefined): string | undefined {
  if (value === undefined) return undefined
  const numeric = typeof value === 'string' ? Number(value) : value
  return LEAD_STATUSES.find((status) => status.value === numeric)?.label
}

const LEAD_STATUS_EN_NAMES = [
  'New',
  'Interested',
  'ThinkingTime',
  'Negotiating',
  'TrialTaken',
  'Declined',
  'Confirmed',
  'Assigned',
  'Paid',
  'WrongNumber',
  'NextCourse',
  'WhatsAppDetails',
] as const

/** يحوّل النص القادم من ToLeadStatusString (أو "New" / اسم التعداد) إلى التسمية العربية المعروضة */
export function leadStatusLabelFromBackend(value: string | undefined): string | undefined {
  if (!value) return undefined
  const trimmed = value.trim()
  return (
    LEAD_STATUSES.find((status) => status.label === trimmed)?.label ??
    LEAD_STATUSES[
      LEAD_STATUS_EN_NAMES.findIndex((name) => name.toLowerCase() === trimmed.toLowerCase())
    ]?.label
  )
}
