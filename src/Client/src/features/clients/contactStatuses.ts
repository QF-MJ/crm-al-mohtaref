export type ContactStatusValue = 1 | 2 | 3 | 4 | 5

export interface ContactStatusOption {
  value: ContactStatusValue
  label: string
}

// تعداد ContactStatus في الباك (None=1, NoAnswer=2, Contacted=3, CallLater=4, Contacting=5)
// مع التسميات العربية من ToContactStatusString. يُستخدم كفلتر في GET /api/contacts.
export const CONTACT_STATUSES: readonly ContactStatusOption[] = [
  { value: 1, label: 'لا يوجد' },
  { value: 2, label: 'لم يرد' },
  { value: 3, label: 'تم التواصل' },
  { value: 4, label: 'اتصال لاحقاً' },
  { value: 5, label: 'قيد التواصل' },
] as const

// «قيد التواصل» (5) غير متاحة للاختيار في القوائم، مع بقاء تسميتها للعرض إن وردت من الباك
export const CONTACT_STATUS_OPTIONS = CONTACT_STATUSES.filter((status) => status.value !== 5).map(
  (status) => ({
    value: String(status.value),
    label: status.label,
  }),
)

export function contactStatusLabel(value: number | string | undefined): string | undefined {
  if (value === undefined) return undefined
  const numeric = typeof value === 'string' ? Number(value) : value
  return CONTACT_STATUSES.find((status) => status.value === numeric)?.label
}

const CONTACT_STATUS_EN_NAMES = [
  'None',
  'NoAnswer',
  'Contacted',
  'CallLater',
  'Contacting',
] as const

/** يقبل النص العربي أو اسم التعداد الإنجليزي ويعيد التسمية العربية */
export function contactStatusLabelFromBackend(value: string | undefined): string | undefined {
  if (!value) return undefined
  const trimmed = value.trim()
  const byLabel = CONTACT_STATUSES.find((status) => status.label === trimmed)?.label
  if (byLabel) return byLabel
  return CONTACT_STATUSES[
    CONTACT_STATUS_EN_NAMES.findIndex((name) => name.toLowerCase() === trimmed.toLowerCase())
  ]?.label
}
