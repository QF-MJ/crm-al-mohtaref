import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { AlertCircle, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { paths } from '@/app/router/paths'
import { describeApiError } from '@/api/errors'
import { useDeleteTask } from '../api/tasks.queries'
import type { TaskDetail } from '../types'

// حذف مهمة (TM-06): DELETE /api/tasks/{id}، لمدير الإدارة فقط.
// الباك يرفض (409) حذف مهمة فرعية أو مهمة لها مهام فرعية، فنعطّل الزر مسبقاً ونشرح السبب،
// ونعرض رسالة الخادم إن رفض لأي سبب آخر.
export function DeleteTaskButton({ task }: { task: TaskDetail }) {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)
  const [errorMessage, setErrorMessage] = useState('')
  const deleteMutation = useDeleteTask()

  const blockedReason = task.parentTask
    ? t('tasks.deleteBlockedSubTask')
    : task.subTasks?.length
      ? t('tasks.deleteBlockedHasSubTasks')
      : ''

  useEffect(() => {
    if (!open) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !deleteMutation.isPending) setOpen(false)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, deleteMutation.isPending])

  const confirm = () => {
    setErrorMessage('')
    deleteMutation.mutate(task.id, {
      onSuccess: () => {
        toast.success(t('tasks.deleteSuccess'))
        navigate(paths.tasks, { replace: true })
      },
      onError: (error) => setErrorMessage(describeApiError(error, t, 'tasks.deleteFailed')),
    })
  }

  return (
    <>
      <Button
        type="button"
        variant="destructive"
        onClick={() => {
          setErrorMessage('')
          setOpen(true)
        }}
        disabled={Boolean(blockedReason)}
        title={blockedReason || undefined}
      >
        <Trash2 aria-hidden="true" />
        {t('tasks.delete')}
      </Button>

      {open && (
        <div
          className="fixed inset-0 z-50 grid place-items-center bg-black/40 p-4"
          role="presentation"
          onClick={() => {
            if (!deleteMutation.isPending) setOpen(false)
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="delete-task-title"
            aria-describedby="delete-task-message"
            className="w-full max-w-sm rounded-lg border bg-card p-5 shadow-lg"
            onClick={(event) => event.stopPropagation()}
          >
            <h2 id="delete-task-title" className="text-base font-semibold">
              {t('tasks.deleteTitle')}
            </h2>
            <p id="delete-task-message" className="mt-2 text-sm text-muted-foreground">
              {t('tasks.deleteMessage', { title: task.title })}
            </p>
            {errorMessage && (
              <p
                role="alert"
                className="mt-3 flex items-start gap-2 rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-800"
              >
                <AlertCircle aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
                {errorMessage}
              </p>
            )}
            <div className="mt-5 flex justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setOpen(false)}
                disabled={deleteMutation.isPending}
              >
                {t('actions.cancel')}
              </Button>
              <Button
                type="button"
                variant="destructive"
                size="sm"
                onClick={confirm}
                disabled={deleteMutation.isPending}
              >
                {deleteMutation.isPending ? t('tasks.deleting') : t('tasks.deleteConfirm')}
              </Button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
