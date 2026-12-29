import { useTranslation } from 'react-i18next'
import { Badge } from '@/components/ui/badge'
import { STATUS_VARIANTS } from '../lib/issueStatus'
import type { IssueStatus } from '../types'

// حالة غير معروفة (نص جديد من الباك) تظهر بنصها ولون محايد بدل أن تكسر الصفحة
export function IssueStatusBadge({
  status,
  fallbackLabel,
}: {
  status: IssueStatus | null
  fallbackLabel?: string
}) {
  const { t } = useTranslation()

  if (!status) {
    return fallbackLabel ? (
      <Badge variant="neutral" dot>
        {fallbackLabel}
      </Badge>
    ) : (
      <span className="text-xs text-muted-foreground">{t('issues.unknownStatus')}</span>
    )
  }

  return (
    <Badge variant={STATUS_VARIANTS[status]} dot>
      {t(`issues.statuses.${status}`)}
    </Badge>
  )
}
