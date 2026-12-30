import { parseApiDate } from '@/features/tasks'

export function formatCourseDate(value: string): string {
  const date = parseApiDate(value)
  return date
    ? new Intl.DateTimeFormat('en-GB', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
      }).format(date)
    : '—'
}

/** Whole calendar days from today, or undefined for an invalid date */
export function daysUntil(value: string): number | undefined {
  const date = parseApiDate(value)
  if (!date) return undefined
  const today = new Date()
  const start = Date.UTC(today.getFullYear(), today.getMonth(), today.getDate())
  const end = Date.UTC(date.getFullYear(), date.getMonth(), date.getDate())
  return Math.max(0, Math.round((end - start) / 86_400_000))
}

export const formatAmount = (value: number) =>
  new Intl.NumberFormat('en-US', { maximumFractionDigits: 2 }).format(value)
