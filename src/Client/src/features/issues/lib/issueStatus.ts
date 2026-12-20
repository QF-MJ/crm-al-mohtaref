import type { BadgeVariant } from '@/components/ui/badge'
import type { IssueStatus } from '../types'

// نفس النصوص في IssueStatus.ToIssueStatusString بالباك (EnumExtensions)، حرفياً.
// الباك يعيد هذا النص فقط في الردود، فنستخدمه لاستنتاج قيمة الـ enum.
const ARABIC_NAMES: Record<IssueStatus, string> = {
  Open: 'مفتوحة',
  InProgress: 'قيد المعالجة',
  Resolved: 'تم الحل',
  Closed: 'مغلقة',
}

const normalize = (value: string) => value.trim().replace(/\s+/g, ' ')

const BY_ARABIC_NAME = new Map(
  Object.entries(ARABIC_NAMES).map(([status, name]) => [name, status as IssueStatus]),
)

/** يحوّل الاسم العربي القادم من الباك إلى قيمة الـ enum، أو null إن كان غير معروف */
export function statusFromArabicName(name?: string | null): IssueStatus | null {
  if (!name) return null
  return BY_ARABIC_NAME.get(normalize(name)) ?? null
}

/** الاسم العربي كما يرسله الباك (للمحاكاة في mocks فقط) */
export function arabicNameOf(status: IssueStatus): string {
  return ARABIC_NAMES[status]
}

export const STATUS_VARIANTS: Record<IssueStatus, BadgeVariant> = {
  Open: 'warning',
  InProgress: 'info',
  Resolved: 'success',
  Closed: 'neutral',
}

/**
 * قواعد UpdateIssueStatusCommandHandler: الإغلاق مسموح فقط إذا كانت المشكلة "تم الحل"
 * ولها ملاحظة حل. الباك هو الحكم النهائي، وهذا للتوضيح المسبق في الواجهة فقط.
 */
export function canCloseIssue(status: IssueStatus | null, resolutionNote: string): boolean {
  return status === 'Resolved' && resolutionNote.trim().length > 0
}

/** UpdateIssueResolutionNoteCommandHandler: الملاحظة تُضاف أو تُعدّل فقط في حالة "تم الحل" */
export function canEditResolutionNote(status: IssueStatus | null): boolean {
  return status === 'Resolved'
}
