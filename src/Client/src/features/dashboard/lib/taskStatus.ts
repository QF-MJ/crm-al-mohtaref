import type { TaskStatusValue } from '@/features/tasks'

export const STATUS_ORDER: TaskStatusValue[] = [
  'Pending',
  'InProgress',
  'OnHold',
  'Completed',
  'Cancelled',
]
export const STATUS_FILL: Record<TaskStatusValue, string> = {
  Pending: 'bg-slate-400',
  InProgress: 'bg-sky-500',
  OnHold: 'bg-amber-500',
  Completed: 'bg-teal-600',
  Cancelled: 'bg-rose-500',
}
