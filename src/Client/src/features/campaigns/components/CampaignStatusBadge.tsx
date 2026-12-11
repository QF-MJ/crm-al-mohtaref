import { useTranslation } from 'react-i18next'
import { Badge } from '@/components/ui/badge'
import { STATUS_VARIANTS } from '../lib/campaignStatus'
import type { CampaignStatus } from '../types'

// حالة غير معروفة (نص جديد من الباك) تظهر بنصها ولون محايد بدل أن تكسر الصفحة
export function CampaignStatusBadge({
  status,
  fallbackLabel,
}: {
  status: CampaignStatus | null
  fallbackLabel?: string
}) {
  const { t } = useTranslation()

  if (!status) {
    return fallbackLabel ? (
      <Badge variant="neutral" dot>
        {fallbackLabel}
      </Badge>
    ) : (
      <span className="text-xs text-slate-400">{t('campaigns.unknownStatus')}</span>
    )
  }

  return (
    <Badge variant={STATUS_VARIANTS[status]} dot>
      {t(`campaigns.statuses.${status}`)}
    </Badge>
  )
}
