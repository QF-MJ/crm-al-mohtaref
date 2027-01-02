import { useId, useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { CheckCircle2, Download, ExternalLink, Layers, Link2, Loader2, RefreshCw } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { describeApiError } from '@/api/errors'
import { CampaignStatusBadge, type CampaignDetails } from '@/features/campaigns'
import { LookupSelect, type LookupOptions } from '@/features/lookups'
import { useLinkSpreadsheet, useSyncSheets } from '../api/import.queries'
import { isGoogleSheetUrl, spreadsheetUrl } from '../constants'
import { BadgeLine, Notice, StepFooter } from './StepParts'

interface CampaignStepProps {
  campaignId: string
  onCampaignChange: (value: string) => void
  campaignOptions: LookupOptions
  campaign?: CampaignDetails
  isCampaignLoading: boolean
  campaignError: string
  /** ربط الملف ومزامنته: مدير التسويق أو مدير الإدارة فقط */
  canManage: boolean
  onImport: () => void
  isImporting: boolean
  importError: string
  onCancel: () => void
}

export function CampaignStep({
  campaignId,
  onCampaignChange,
  campaignOptions,
  campaign,
  isCampaignLoading,
  campaignError,
  canManage,
  onImport,
  isImporting,
  importError,
  onCancel,
}: CampaignStepProps) {
  const { t } = useTranslation()
  const campaignLabelId = useId()

  const hasCampaign = Boolean(campaign)
  const hasSheets = Boolean(campaign?.sheets.length)
  const canImport = campaign ? campaign.status === 'InProgress' : true

  return (
    <div className="space-y-5">
      <p className="text-sm text-slate-600">{t('contacts.import.campaign.description')}</p>

      <div className="space-y-1.5">
        <span id={campaignLabelId} className="block text-xs font-medium text-slate-500">
          {t('contacts.import.campaign.label')}
        </span>
        <LookupSelect
          aria-labelledby={campaignLabelId}
          className="mt-1.5"
          value={campaignId}
          options={campaignOptions}
          pinned={[{ id: '', name: t('contacts.import.campaign.allOption') }]}
          placeholder={campaign?.title ?? t('contacts.import.campaign.label')}
          onValueChange={onCampaignChange}
        />
      </div>

      {campaignId && isCampaignLoading && (
        <p className="flex items-center gap-2 text-sm text-slate-500">
          <Loader2 aria-hidden="true" className="size-4 animate-spin" />
          {t('contacts.import.campaign.loading')}
        </p>
      )}

      {campaignError && <Notice tone="error">{campaignError}</Notice>}

      {campaign && (
        <div className="space-y-4 rounded-xl border border-slate-200 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="font-medium text-slate-800" dir="auto">
              {campaign.title}
            </p>
            <CampaignStatusBadge status={campaign.status} fallbackLabel={campaign.statusLabel} />
          </div>

          {campaign.spreadsheetId ? (
            <LinkedSpreadsheet campaign={campaign} canManage={canManage} />
          ) : (
            <SpreadsheetLink campaign={campaign} canManage={canManage} />
          )}

          {hasSheets && !canImport && (
            <Notice tone="warning">{t('contacts.import.confirm.inProgressOnly')}</Notice>
          )}
          {hasSheets && canImport && (
            <Notice tone="info">{t('contacts.import.confirm.note')}</Notice>
          )}
          {importError && <Notice tone="error">{importError}</Notice>}
        </div>
      )}

      {!campaign && (
        <div className="space-y-3 rounded-xl border border-slate-200 p-4">
          <Notice tone="info">{t('contacts.import.confirm.allCampaignsNote')}</Notice>
          {importError && <Notice tone="error">{importError}</Notice>}
        </div>
      )}

      <StepFooter>
        <Button type="button" variant="outline" onClick={onCancel} disabled={isImporting}>
          {t('contacts.import.cancel')}
        </Button>
        <Button
          type="button"
          onClick={onImport}
          disabled={isImporting || (hasCampaign ? !hasSheets || !canImport : false)}
        >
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

function SpreadsheetLink({
  campaign,
  canManage,
}: {
  campaign: CampaignDetails
  canManage: boolean
}) {
  const { t } = useTranslation()
  const inputId = useId()
  const [url, setUrl] = useState('')
  const [error, setError] = useState('')
  const link = useLinkSpreadsheet(campaign.id)

  if (!canManage) {
    return <Notice tone="warning">{t('contacts.import.sheet.askMarketing')}</Notice>
  }
  // الباك يرفض ربط الملف لأي حملة غير معتمدة
  if (campaign.status !== 'Approved') {
    return <Notice tone="warning">{t('contacts.import.sheet.approvedOnly')}</Notice>
  }

  const submit = (event: FormEvent) => {
    event.preventDefault()
    const value = url.trim()
    if (!isGoogleSheetUrl(value)) {
      setError(t('contacts.import.sheet.invalid'))
      return
    }
    setError('')
    link.mutate(value, {
      onSuccess: () => {
        setUrl('')
        toast.success(t('contacts.import.sheet.linked'))
      },
      onError: (linkError) =>
        setError(describeApiError(linkError, t, 'contacts.import.errors.link')),
    })
  }

  return (
    <form onSubmit={submit} className="space-y-3" noValidate>
      <p className="text-sm text-slate-600">{t('contacts.import.sheet.modeHint')}</p>
      <div className="space-y-1.5">
        <label htmlFor={inputId} className="block text-xs font-medium text-slate-500">
          {t('contacts.import.sheet.label')}
        </label>
        <div className="flex flex-col gap-2 sm:flex-row">
          <Input
            id={inputId}
            dir="ltr"
            type="url"
            inputMode="url"
            value={url}
            onChange={(event) => {
              setUrl(event.target.value)
              setError('')
            }}
            placeholder={t('contacts.import.sheet.placeholder')}
            className="h-10 flex-1 text-start"
            aria-invalid={Boolean(error) || undefined}
          />
          <Button
            type="submit"
            variant="outline"
            className="h-10 shrink-0"
            disabled={link.isPending || !url.trim()}
          >
            {link.isPending ? (
              <Loader2 aria-hidden="true" className="animate-spin" />
            ) : (
              <Link2 aria-hidden="true" />
            )}
            {link.isPending ? t('contacts.import.sheet.linking') : t('contacts.import.sheet.link')}
          </Button>
        </div>
      </div>
      <p className="text-xs leading-6 text-slate-500">{t('contacts.import.sheet.hint')}</p>
      {error && <Notice tone="error">{error}</Notice>}
    </form>
  )
}

function LinkedSpreadsheet({
  campaign,
  canManage,
}: {
  campaign: CampaignDetails
  canManage: boolean
}) {
  const { t } = useTranslation()
  const [error, setError] = useState('')
  const sync = useSyncSheets(campaign.id)
  const sheets = campaign.sheets

  const runSync = () => {
    setError('')
    sync.mutate(undefined, {
      onSuccess: () => toast.success(t('contacts.import.sheet.synced')),
      onError: (syncError) =>
        setError(describeApiError(syncError, t, 'contacts.import.errors.sync')),
    })
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <BadgeLine icon={<CheckCircle2 aria-hidden="true" className="size-4" />}>
          {t('contacts.import.sheet.connected')}
        </BadgeLine>
        <a
          href={spreadsheetUrl(campaign.spreadsheetId)}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-teal-800 underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
        >
          <ExternalLink aria-hidden="true" className="size-4" />
          {t('contacts.import.sheet.open')}
        </a>
      </div>

      {sheets.length > 0 ? (
        <div className="space-y-2">
          <p className="text-xs font-medium text-slate-500">
            {t('contacts.import.sheet.tabs', { count: sheets.length })}
          </p>
          <ul className="flex flex-wrap gap-2">
            {sheets.map((sheet) => (
              <li
                key={sheet.id}
                className="inline-flex items-center gap-1.5 rounded-lg bg-slate-100 px-2.5 py-1 text-xs text-slate-700"
                dir="auto"
              >
                <Layers aria-hidden="true" className="size-3.5 text-slate-400" />
                {sheet.name}
              </li>
            ))}
          </ul>
        </div>
      ) : (
        <Notice tone="info">
          {canManage
            ? t('contacts.import.sheet.syncNeeded')
            : t('contacts.import.sheet.syncAskMarketing')}
        </Notice>
      )}

      {canManage && (
        <div className="flex flex-wrap items-center gap-3">
          <Button type="button" variant="outline" onClick={runSync} disabled={sync.isPending}>
            {sync.isPending ? (
              <Loader2 aria-hidden="true" className="animate-spin" />
            ) : (
              <RefreshCw aria-hidden="true" />
            )}
            {sync.isPending ? t('contacts.import.sheet.syncing') : t('contacts.import.sheet.sync')}
          </Button>
          <span className="text-xs text-slate-400">{t('contacts.import.sheet.syncHint')}</span>
        </div>
      )}

      {error && <Notice tone="error">{error}</Notice>}
    </div>
  )
}
