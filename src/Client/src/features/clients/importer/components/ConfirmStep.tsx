import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Download, Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { CampaignStatusBadge, type CampaignDetails } from '@/features/campaigns'
import { Notice, StepFooter } from './StepParts'

interface ConfirmStepProps {
  campaign: CampaignDetails
  onBack: () => void
  onImport: () => void
  isImporting: boolean
  error: string
}

export function ConfirmStep({ campaign, onBack, onImport, isImporting, error }: ConfirmStepProps) {
  const { t } = useTranslation()
  // الباك يستورد من الحملات قيد التنفيذ فقط (CampaignRepository.GetActiveCampaignsAsync)
  const canImport = campaign.status === 'InProgress'

  return (
    <div className="space-y-5">
      <p className="text-sm text-slate-600">{t('contacts.import.confirm.description')}</p>

      <dl className="divide-y divide-slate-100 rounded-xl bg-slate-50/60 px-4 text-sm">
        <SummaryRow label={t('contacts.import.confirm.campaign')} value={campaign.title} />
        <SummaryRow
          label={t('contacts.import.confirm.status')}
          value={
            <CampaignStatusBadge status={campaign.status} fallbackLabel={campaign.statusLabel} />
          }
        />
        <SummaryRow
          label={t('contacts.import.confirm.sheets')}
          value={campaign.sheets.map((sheet) => sheet.name).join('، ')}
        />
      </dl>

      {canImport ? (
        <Notice tone="info">{t('contacts.import.confirm.note')}</Notice>
      ) : (
        <Notice tone="warning">{t('contacts.import.confirm.inProgressOnly')}</Notice>
      )}

      {error && <Notice tone="error">{error}</Notice>}

      <StepFooter>
        <Button type="button" variant="outline" onClick={onBack} disabled={isImporting}>
          {t('contacts.import.back')}
        </Button>
        <Button type="button" onClick={onImport} disabled={!canImport || isImporting}>
          {isImporting ? (
            <Loader2 aria-hidden="true" className="animate-spin" />
          ) : (
            <Download aria-hidden="true" />
          )}
          {isImporting ? t('contacts.import.confirm.importing') : t('contacts.import.confirm.import')}
        </Button>
      </StepFooter>
    </div>
  )
}

function SummaryRow({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 py-3">
      <dt className="text-slate-500">{label}</dt>
      <dd className="font-semibold text-slate-800" dir="auto">
        {value}
      </dd>
    </div>
  )
}
