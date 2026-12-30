// حالات العميل في الحملة (CampaignLead) كما في تعدادات الباك:
// LeadStatus و ContactStatus و PaymentStatus (Domain/Enums).
// الطلبات ترسل اسم التعداد الإنجليزي (JsonStringEnumConverter وربط الاستعلام يقبلانه)،
// والردود ترسل الاسم العربي من EnumExtensions، لذلك نحفظ الاسم العربي للمطابقة.
// النصوص المعروضة للمستخدم في ملفات الترجمة: customerStatus.lead / contact / payment.

interface StatusEntry<TValue extends string> {
  value: TValue
  /** الاسم العربي كما يرسله الباك في الردود (إن وُجد) */
  backendName?: string
}

export type LeadStatusValue =
  | 'New'
  | 'Interested'
  | 'ThinkingTime'
  | 'Negotiating'
  | 'TrialTaken'
  | 'Declined'
  | 'Confirmed'
  | 'Assigned'
  | 'WrongNumber'
  | 'NextCourse'
  | 'WhatsAppDetails'

/** ToLeadStatusString في الباك (لا يوجد اسم عربي لـ New، فيُرسل "New" كما هو) */
export const LEAD_STATUSES: readonly StatusEntry<LeadStatusValue>[] = [
  { value: 'New', backendName: 'New' },
  { value: 'Interested', backendName: 'مهتم' },
  { value: 'ThinkingTime', backendName: 'طلب وقت للتفكير' },
  { value: 'Negotiating', backendName: 'قيد التفاوض' },
  { value: 'TrialTaken', backendName: 'أخذ تجربة' },
  { value: 'Declined', backendName: 'اعتذار مطلق' },
  { value: 'Confirmed', backendName: 'تم التثبيت' },
  { value: 'Assigned', backendName: 'تم التسكين' },
  { value: 'WrongNumber', backendName: 'رقم خاطئ' },
  { value: 'NextCourse', backendName: 'دورة أخرى' },
  { value: 'WhatsAppDetails', backendName: 'تفاصيل واتس' },
]

export type ContactStatusValue = 'None' | 'NoAnswer' | 'Contacted' | 'CallLater' | 'Contacting'

/** ToContactStatusString في الباك */
export const CONTACT_STATUSES: readonly StatusEntry<ContactStatusValue>[] = [
  { value: 'None', backendName: 'لا يوجد' },
  { value: 'NoAnswer', backendName: 'لم يرد' },
  { value: 'Contacted', backendName: 'تم التواصل' },
  { value: 'CallLater', backendName: 'اتصال لاحقاً' },
  { value: 'Contacting', backendName: 'قيد التواصل' },
]

export type PaymentStatusValue = 'Unpaid' | 'PartiallyPaid' | 'PendingRemainingPayment' | 'Paid'

/** الباك لا يرسل حالة الدفع في أي رد حالياً، فهي للفلترة فقط */
export const PAYMENT_STATUSES: readonly StatusEntry<PaymentStatusValue>[] = [
  { value: 'Unpaid' },
  { value: 'PartiallyPaid' },
  { value: 'PendingRemainingPayment' },
  { value: 'Paid' },
]

const normalize = (value: string) => value.trim().replace(/\s+/g, ' ')

function fromBackendName<TValue extends string>(
  list: readonly StatusEntry<TValue>[],
  name: string | undefined,
): TValue | undefined {
  if (!name) return undefined
  const target = normalize(name)
  return list.find(
    (entry) =>
      entry.value === target || (entry.backendName && normalize(entry.backendName) === target),
  )?.value
}

/** يقبل الاسم الإنجليزي فقط (من الرابط أو التخزين)، ويتجاهل أي قيمة قديمة غير موجودة */
function parseValue<TValue extends string>(
  list: readonly StatusEntry<TValue>[],
  raw: string | null | undefined,
): TValue | undefined {
  return list.find((entry) => entry.value === raw)?.value
}

export const leadStatusFromName = (name: string | undefined) => fromBackendName(LEAD_STATUSES, name)
export const contactStatusFromName = (name: string | undefined) =>
  fromBackendName(CONTACT_STATUSES, name)

export const parseLeadStatus = (raw: string | null | undefined) => parseValue(LEAD_STATUSES, raw)
export const parseContactStatus = (raw: string | null | undefined) =>
  parseValue(CONTACT_STATUSES, raw)
export const parsePaymentStatus = (raw: string | null | undefined) =>
  parseValue(PAYMENT_STATUSES, raw)

/**
 * قواعد الباك (CurrentUserExtensions.EnsureAllowedForCustomerStatus):
 * مهمة التواصل لمن حالة تواصله "لا يوجد" أو "اتصال لاحقاً"،
 * ومهمة الدفع لمن حالة دفعه "لم يدفع" أو "دفع جزئي".
 */
export const CONTACT_TASK_STATUSES: readonly ContactStatusValue[] = ['None', 'CallLater']
export const PAYMENT_TASK_STATUSES: readonly PaymentStatusValue[] = ['Unpaid', 'PartiallyPaid']
