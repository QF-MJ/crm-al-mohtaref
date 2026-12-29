import type { TFunction } from 'i18next'
import type { EscalationLevel, IssueType } from '../types'

// القيمة المعروفة تُترجم بلغة الواجهة؛ وإن كانت جديدة على الواجهة نعرض النص العربي القادم من الباك

export function issueTypeLabel(t: TFunction, type: IssueType | null, fallback = ''): string {
  return type ? t(`issues.types.${type}`) : fallback
}

export function escalationLabel(
  t: TFunction,
  level: EscalationLevel | null,
  fallback = '',
): string {
  return level ? t(`issues.escalation.levels.${level}`) : fallback
}
