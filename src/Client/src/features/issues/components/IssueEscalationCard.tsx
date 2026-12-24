import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { Send } from 'lucide-react'
import { Badge, type BadgeVariant } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Select, type SelectOption } from '@/components/ui/select'
import { describeApiError } from '@/api/errors'
import { useUpdateIssueEscalation } from '../api/issues.queries'
import { canEscalate } from '../lib/issueStatus'
import { escalationLabel } from '../lib/labels'
import { ESCALATION_LEVELS, type EscalationLevel, type IssueDetails } from '../types'

const ESCALATION_VARIANTS: Record<EscalationLevel, BadgeVariant> = {
  None: 'neutral',
  CustomerServiceManager: 'warning',
  Administration: 'danger',
}

/** شارة مستوى التصعيد؛ القيمة غير المعروفة تظهر بنص الباك ولون محايد */
export function EscalationBadge({ issue }: { issue: IssueDetails }) {
  const { t } = useTranslation()
  const label = escalationLabel(t, issue.escalationLevel, issue.escalationLabel) || '—'
  return (
    <Badge
      variant={issue.escalationLevel ? ESCALATION_VARIANTS[issue.escalationLevel] : 'neutral'}
      dot
    >
      {label}
    </Badge>
  )
}

// PATCH /api/issues/{id}/escalation-level: نفس من يغيّر الحالة (المنشئ، المسند إليه، مدير خدمة العملاء، الإدارة).
// UpdateIssueEscalationLevelCommandHandler يرفض التعديل بعد "تم الحل" أو "مغلقة".
export function IssueEscalationCard({ issue, canWork }: { issue: IssueDetails; canWork: boolean }) {
  const { t } = useTranslation()
  const mutation = useUpdateIssueEscalation(issue.id)
  const [selected, setSelected] = useState<string>(issue.escalationLevel ?? '')
  // إعادة ضبط الاختيار إذا تغيّر المستوى بعد إعادة الجلب
  const [synced, setSynced] = useState(issue.escalationLevel)
  if (synced !== issue.escalationLevel) {
    setSynced(issue.escalationLevel)
    setSelected(issue.escalationLevel ?? '')
  }

  const editable = canEscalate(issue.status)

  const options: SelectOption[] = [
    ...(issue.escalationLevel
      ? []
      : [{ value: '', label: issue.escalationLabel || '—', disabled: true }]),
    ...ESCALATION_LEVELS.map((level) => ({
      value: level,
      label: t(`issues.escalation.levels.${level}`),
    })),
  ]

  const save = () => {
    if (!selected || selected === issue.escalationLevel) return
    const next = selected as EscalationLevel
    mutation.mutate(next, {
      onSuccess: () =>
        toast.success(
          t('issues.escalation.changed', { level: t(`issues.escalation.levels.${next}`) }),
        ),
      onError: (error) => toast.error(describeApiError(error, t, 'issues.escalation.failed')),
    })
  }

  return (
    <section className="rounded-2xl border border-border bg-card p-5 shadow-sm sm:p-6">
      <h2 className="flex items-center gap-2 font-semibold text-foreground">
        <Send aria-hidden="true" className="size-4 text-muted-foreground" />
        {t('issues.escalation.title')}
      </h2>

      <div className="mt-4 flex items-center justify-between gap-3">
        <span className="text-xs text-muted-foreground">{t('issues.escalation.current')}</span>
        <EscalationBadge issue={issue} />
      </div>

      {!canWork ? (
        <p className="mt-3 text-xs leading-6 text-muted-foreground">
          {t('issues.escalation.readOnly')}
        </p>
      ) : !editable ? (
        <p className="mt-3 text-xs leading-6 text-muted-foreground">
          {t('issues.escalation.lockedAfterResolve')}
        </p>
      ) : (
        <div className="mt-4 space-y-2 border-t border-border pt-4">
          <label htmlFor="issue-escalation" className="text-xs text-muted-foreground">
            {t('issues.escalation.update')}
          </label>
          <Select
            id="issue-escalation"
            value={selected}
            options={options}
            onValueChange={setSelected}
            disabled={mutation.isPending}
            className="h-9 w-full text-sm"
          />
          <Button
            type="button"
            size="sm"
            onClick={save}
            disabled={mutation.isPending || !selected || selected === issue.escalationLevel}
          >
            {mutation.isPending ? t('issues.saving') : t('issues.escalation.save')}
          </Button>
        </div>
      )}
    </section>
  )
}
