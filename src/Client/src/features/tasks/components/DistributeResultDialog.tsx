import { useTranslation } from 'react-i18next'
import { CheckCircle2, ListChecks } from 'lucide-react'
import { Button } from '@/components/ui/button'
import type { DistributeContactsResult } from '../types'

interface DistributeResultDialogProps {
  result: DistributeContactsResult
  onViewTasks: () => void
  onClose: () => void
}

/**
 * نتيجة POST /api/tasks/distribute.
 * remainingContactsCount في الباك = السعة غير المستخدمة (أماكن شاغرة في المهام)،
 * وليس عدد العملاء الذين لم يُوزَّعوا، لذلك نعرضه بهذا المعنى.
 */
export function DistributeResultDialog({
  result,
  onViewTasks,
  onClose,
}: DistributeResultDialogProps) {
  const { t, i18n } = useTranslation()
  const capacity = result.totalDistributedContacts + result.remainingContactsCount
  const usedPercent =
    capacity > 0 ? Math.round((result.totalDistributedContacts / capacity) * 100) : 0
  const number = (value: number) => value.toLocaleString(i18n.language)

  const stats = [
    { key: 'distributed', value: result.totalDistributedContacts },
    { key: 'tasks', value: result.totalCreatedTasks },
    { key: 'subTasks', value: result.totalCreatedSubTasks },
    { key: 'remaining', value: result.remainingContactsCount },
  ]

  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-black/40 p-4" role="presentation">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="distribute-result-title"
        className="w-full max-w-lg rounded-2xl border bg-card p-6 shadow-lg"
      >
        <h2 id="distribute-result-title" className="flex items-center gap-2 text-lg font-semibold">
          <CheckCircle2 aria-hidden="true" className="size-5 text-teal-600" />
          {t('tasks.distribute.resultTitle')}
        </h2>

        <dl className="mt-5 grid grid-cols-2 gap-3">
          {stats.map((stat) => (
            <div
              key={stat.key}
              className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3"
            >
              <dt className="text-xs text-slate-500">{t(`tasks.distribute.result.${stat.key}`)}</dt>
              <dd
                className="mt-1 text-2xl font-bold tabular-nums text-slate-800"
                data-stat={stat.key}
              >
                {number(stat.value)}
              </dd>
            </div>
          ))}
        </dl>

        <div className="mt-5 space-y-1.5">
          <div className="flex justify-between text-xs text-slate-600">
            <span>{t('tasks.distribute.result.capacityUsed')}</span>
            <span className="tabular-nums">{usedPercent}%</span>
          </div>
          <div
            className="h-2.5 overflow-hidden rounded-full bg-slate-200"
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={usedPercent}
          >
            <div className="h-full rounded-full bg-teal-600" style={{ width: `${usedPercent}%` }} />
          </div>
          <p className="text-xs leading-5 text-slate-500">
            {result.remainingContactsCount > 0
              ? t('tasks.distribute.result.remainingHint', { count: result.remainingContactsCount })
              : t('tasks.distribute.result.fullHint')}
          </p>
        </div>

        <div className="mt-6 flex justify-end gap-2">
          <Button type="button" variant="outline" onClick={onClose}>
            {t('tasks.distribute.close')}
          </Button>
          <Button type="button" onClick={onViewTasks}>
            <ListChecks aria-hidden="true" />
            {t('tasks.distribute.viewTasks')}
          </Button>
        </div>
      </div>
    </div>
  )
}
