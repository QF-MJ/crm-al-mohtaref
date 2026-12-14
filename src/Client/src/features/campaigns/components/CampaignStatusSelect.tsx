import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { Loader2 } from 'lucide-react'
import { Select, type SelectOption } from '@/components/ui/select'
import { describeApiError } from '@/api/errors'
import { cn } from '@/lib/utils'
import { useUpdateCampaignStatus } from '../api/campaigns.queries'
import { CAMPAIGN_STATUSES, type CampaignStatus } from '../types'

// قائمة منسدلة لتغيير حالة الحملة مباشرة (من القائمة أو من صفحة التفاصيل).
// تُرسل PATCH /api/campaigns/{id}/status ثم تحدّث القائمة والتفاصيل.
// هذا هو المكان الوحيد لتغيير الحالة (لم تعد ضمن فورم التعديل PUT).
// تظهر فقط لمن يملك campaigns.changeStatus (مدير الإدارة)،
// وغيره يرى CampaignStatusBadge للقراءة فقط.
export function CampaignStatusSelect({
  campaignId,
  campaignTitle,
  status,
  fallbackLabel,
  className,
}: {
  campaignId: string
  campaignTitle: string
  status: CampaignStatus | null
  fallbackLabel?: string
  className?: string
}) {
  const { t } = useTranslation()
  const mutation = useUpdateCampaignStatus()

  const options: SelectOption[] = [
    // حالة غير معروفة من الباك: نعرض نصها كخيار معطّل حتى لا يظهر الحقل فارغاً
    ...(status
      ? []
      : [{ value: '', label: fallbackLabel || t('campaigns.unknownStatus'), disabled: true }]),
    ...CAMPAIGN_STATUSES.map((value) => ({ value, label: t(`campaigns.statuses.${value}`) })),
  ]

  const change = (next: string) => {
    if (!next || next === status) return
    const nextStatus = next as CampaignStatus
    mutation.mutate(
      { campaignId, status: nextStatus },
      {
        onSuccess: () =>
          toast.success(
            t('campaigns.statusChanged', {
              title: campaignTitle,
              status: t(`campaigns.statuses.${nextStatus}`),
            }),
          ),
        onError: (error) => toast.error(describeApiError(error, t, 'campaigns.statusChangeFailed')),
      },
    )
  }

  return (
    <span className="inline-flex items-center gap-2">
      <Select
        aria-label={t('campaigns.changeStatusFor', { title: campaignTitle })}
        value={status ?? ''}
        options={options}
        onValueChange={change}
        disabled={mutation.isPending}
        className={cn('h-8 min-w-36 text-xs', className)}
      />
      {mutation.isPending && (
        <Loader2 aria-hidden="true" className="size-4 animate-spin text-slate-400" />
      )}
    </span>
  )
}
