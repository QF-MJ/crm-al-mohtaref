import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { Loader2 } from 'lucide-react'
import { Select } from '@/components/ui/select'
import { describeApiError } from '@/api/errors'
import { cn } from '@/lib/utils'
import { useChangeTaskStatus } from '../api/tasks.queries'
import { TASK_STATUSES, statusFromName } from '../taskEnums'
import type { TaskId, TaskStatusValue } from '../types'

// تغيير حالة المهمة مباشرة من القائمة أو من بطاقة اللوحة (TM-02).
// يظهر لكل من يرى المهمة؛ الباك يتحقق من الملكية (المنفذ أو مدير الإدارة أو مدير قسم المنفذ)
// ويرفض بـ 403 إن لم يحق للمستخدم.
export function TaskStatusSelect({
  taskId,
  taskTitle,
  statusName,
  className,
}: {
  taskId: TaskId
  taskTitle: string
  statusName: string
  className?: string
}) {
  const { t } = useTranslation()
  const mutation = useChangeTaskStatus()
  const current = statusFromName(statusName)

  const change = (value: string) => {
    const status = value as TaskStatusValue
    if (!value || status === current) return
    mutation.mutate(
      { id: taskId, status },
      {
        onSuccess: () =>
          toast.success(
            t('tasks.statusChangedTo', { title: taskTitle, status: t(`tasks.status.${status}`) }),
          ),
        onError: (error) => toast.error(describeApiError(error, t)),
      },
    )
  }

  return (
    <span className="inline-flex items-center gap-2">
      <Select
        aria-label={t('tasks.changeStatusFor', { title: taskTitle })}
        value={current ?? ''}
        onValueChange={change}
        disabled={mutation.isPending}
        className={cn('h-8 min-w-32 text-xs', className)}
        options={[
          ...(current ? [] : [{ value: '', label: statusName || '—', disabled: true }]),
          ...TASK_STATUSES.map((item) => ({
            value: item.value,
            label: t(`tasks.status.${item.value}`),
          })),
        ]}
      />
      {mutation.isPending && (
        <Loader2 aria-hidden="true" className="size-4 animate-spin text-slate-400" />
      )}
    </span>
  )
}
