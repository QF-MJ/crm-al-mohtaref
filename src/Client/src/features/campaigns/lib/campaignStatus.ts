import type { BadgeVariant } from '@/components/ui/badge'
import type { CampaignStatus } from '../types'

// نفس النصوص في CampaignStatusExtensions.ToArabicName بالباك، حرفياً.
// الباك يعيد هذا النص فقط في الردود، فنستخدمه لاستنتاج قيمة الـ enum.
const ARABIC_NAMES: Record<CampaignStatus, string> = {
  New: 'جديدة',
  Approved: 'معتمدة',
  InProgress: 'قيد التنفيذ',
  Completed: 'مكتملة',
  NeedsModification: 'تحتاج إلى تعديل',
  Cancelled: 'ملغاة',
  Rejected: 'مرفوضة',
}

const BY_ARABIC_NAME = new Map(
  Object.entries(ARABIC_NAMES).map(([status, name]) => [name, status as CampaignStatus]),
)

/** يحوّل الاسم العربي القادم من الباك إلى قيمة الـ enum، أو null إن كان غير معروف */
export function statusFromArabicName(name?: string | null): CampaignStatus | null {
  if (!name) return null
  return BY_ARABIC_NAME.get(name.trim().replace(/\s+/g, ' ')) ?? null
}

export const STATUS_VARIANTS: Record<CampaignStatus, BadgeVariant> = {
  New: 'info',
  Approved: 'success',
  InProgress: 'warning',
  Completed: 'neutral',
  NeedsModification: 'warning',
  Cancelled: 'danger',
  Rejected: 'danger',
}
