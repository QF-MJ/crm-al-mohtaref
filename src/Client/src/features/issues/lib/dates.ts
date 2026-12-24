import { parseApiDate } from '@/features/tasks'

/** تاريخ الباك (بلا منطقة زمنية) → تاريخ مقروء بلغة الواجهة، أو '' إن كان فارغاً */
export function formatIssueDate(value: string, locale: string): string {
  const date = parseApiDate(value || undefined)
  if (!date) return ''
  return new Intl.DateTimeFormat(locale, { dateStyle: 'medium' }).format(date)
}
