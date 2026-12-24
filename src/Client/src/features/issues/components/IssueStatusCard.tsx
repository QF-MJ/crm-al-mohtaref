import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { Activity } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Select, type SelectOption } from '@/components/ui/select'
import { describeApiError } from '@/api/errors'
import { useUpdateIssueStatus } from '../api/issues.queries'
import { canCloseIssue } from '../lib/issueStatus'
import { IssueStatusBadge } from './IssueStatusBadge'
import { ISSUE_STATUSES, type IssueDetails, type IssueStatus } from '../types'

// بطاقة "الحالة" في التصميم: الحالة الحالية + اختيار حالة جديدة + حفظ (PATCH /api/issues/{id}/status).
// "مغلقة" معطّلة حتى تصبح المشكلة "تم الحل" ولها ملاحظة حل، مثل UpdateIssueStatusCommandHandler.
export function IssueStatusCard({ issue, canWork }: { issue: IssueDetails; canWork: boolean }) {
  const { t } = useTranslation()
  const mutation = useUpdateIssueStatus(issue.id)
  const [selected, setSelected] = useState<string>(issue.status ?? '')
  // إذا تغيّرت الحالة من مكان آخر (بطاقة الإغلاق أو إعادة الجلب) نعيد ضبط الاختيار
  const [synced, setSynced] = useState(issue.status)
  if (synced !== issue.status) {
    setSynced(issue.status)
    setSelected(issue.status ?? '')
  }

  const closeAllowed = canCloseIssue(issue.status, issue.resolutionNote)

  const options: SelectOption[] = [
    ...(issue.status
      ? []
      : [{ value: '', label: issue.statusLabel || t('issues.unknownStatus'), disabled: true }]),
    ...ISSUE_STATUSES.map((status) => ({
      value: status,
      label: t(`issues.statuses.${status}`),
      disabled: status === 'Closed' && status !== issue.status && !closeAllowed,
    })),
  ]

  const save = () => {
    if (!selected || selected === issue.status) return
    const next = selected as IssueStatus
    mutation.mutate(next, {
      onSuccess: () =>
        toast.success(t('issues.statusCard.changed', { status: t(`issues.statuses.${next}`) })),
      onError: (error) => toast.error(describeApiError(error, t, 'issues.statusCard.failed')),
    })
  }

  return (
    <section className="rounded-2xl border border-border bg-card p-5 shadow-sm sm:p-6">
      <h2 className="flex items-center gap-2 font-semibold text-foreground">
        <Activity aria-hidden="true" className="size-4 text-muted-foreground" />
        {t('issues.statusCard.title')}
      </h2>

      <div className="mt-4 flex items-center justify-between gap-3">
        <span className="text-xs text-muted-foreground">{t('issues.statusCard.current')}</span>
        <IssueStatusBadge status={issue.status} fallbackLabel={issue.statusLabel} />
      </div>

      {canWork ? (
        <div className="mt-4 space-y-2 border-t border-border pt-4">
          <label htmlFor="issue-status" className="text-xs text-muted-foreground">
            {t('issues.statusCard.update')}
          </label>
          <Select
            id="issue-status"
            value={selected}
            options={options}
            onValueChange={setSelected}
            disabled={mutation.isPending}
            className="h-9 w-full text-sm"
          />
          {!closeAllowed && issue.status !== 'Closed' && (
            <p className="text-xs leading-6 text-muted-foreground">
              {t('issues.statusCard.closeHint')}
            </p>
          )}
          <Button
            type="button"
            size="sm"
            onClick={save}
            disabled={mutation.isPending || !selected || selected === issue.status}
          >
            {mutation.isPending ? t('issues.saving') : t('issues.statusCard.save')}
          </Button>
        </div>
      ) : (
        <p className="mt-3 text-xs leading-6 text-muted-foreground">
          {t('issues.statusCard.readOnly')}
        </p>
      )}
    </section>
  )
}
