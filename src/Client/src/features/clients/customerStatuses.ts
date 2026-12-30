// Enum names accepted by the contactStatus and paymentStatus filters of GET /api/contacts
export const CONTACT_STATUSES = [
  'None',
  'NoAnswer',
  'Contacted',
  'CallLater',
  'Contacting',
] as const

export const PAYMENT_STATUSES = [
  'Unpaid',
  'PartiallyPaid',
  'PendingRemainingPayment',
  'Paid',
] as const

export type ContactStatusValue = (typeof CONTACT_STATUSES)[number]
export type PaymentStatusValue = (typeof PAYMENT_STATUSES)[number]
