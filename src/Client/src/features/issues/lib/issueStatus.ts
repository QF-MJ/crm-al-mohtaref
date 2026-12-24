import type { BadgeVariant } from '@/components/ui/badge'
import type { IssueStatus } from '../types'

/** يقبل القيمة فقط إن كانت من قيم الـ enum المعروفة، وإلا null (قيمة جديدة من الباك لا تكسر الصفحة) */
export function oneOf<T extends string>(values: readonly T[], value: unknown): T | null {
  return typeof value === 'string' && (values as readonly string[]).includes(value)
    ? (value as T)
    : null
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

/** UpdateIssueEscalationLevelCommandHandler: التصعيد ممنوع بعد الحل أو الإغلاق */
export function canEscalate(status: IssueStatus | null): boolean {
  return status !== 'Resolved' && status !== 'Closed'
}
