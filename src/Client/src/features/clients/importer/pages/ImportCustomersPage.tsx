import { useMemo, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { PageHeader } from '@/components/common/PageHeader'
import type { SelectOption } from '@/components/ui/select'
import { paths } from '@/app/router/paths'
import { describeApiError } from '@/api/errors'
import { useAccess } from '@/permissions/useAccess'
import { useCampaign } from '@/features/campaigns'
import { useImportLookups } from '@/features/lookups'
import { useImportContacts } from '../api/import.queries'
import type { ImportResult } from '../types'
import { CampaignStep } from '../components/CampaignStep'
import { ImportStepper, type ImportStep } from '../components/ImportStepper'
import { ResultStep } from '../components/ResultStep'
import {
  RESULTS_VIEW_PARAM,
  RESULTS_VIEW_VALUE,
  clearImportResult,
  loadImportResult,
  saveImportResult,
} from '../lib/resultStorage'

export function ImportCustomersPage() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const access = useAccess()
  const lookupsQuery = useImportLookups()
  const importMutation = useImportContacts()

  const [searchParams, setSearchParams] = useSearchParams()
  // Restore the last result when coming back from a student profile.
  const [restored] = useState(() =>
    searchParams.get(RESULTS_VIEW_PARAM) === RESULTS_VIEW_VALUE ? loadImportResult() : null,
  )
  const [step, setStep] = useState<ImportStep>(restored ? 2 : 1)
  const [campaignId, setCampaignId] = useState(restored?.campaignId ?? '')
  const [result, setResult] = useState<ImportResult | null>(restored?.result ?? null)
  const [importError, setImportError] = useState('')

  const campaignQuery = useCampaign(campaignId || undefined)
  const campaign = campaignQuery.data
  // ربط الملف والأسئلة من صلاحيات التسويق (UpdateSpreadsheet/SyncSheets/UpdateQuestion)
  const canManage = access.can('campaigns.manage')

  const campaigns = lookupsQuery.data?.campaigns
  const campaignOptions = useMemo<SelectOption[]>(
    () => [
      { value: '', label: t('contacts.import.campaign.allOption') },
      ...(campaigns ?? []).map((item) => ({ value: String(item.id), label: item.name })),
    ],
    [campaigns, t],
  )

  const changeCampaign = (value: string) => {
    setCampaignId(value)
    setImportError('')
  }

  const runImport = () => {
    if (campaignId && !campaign) return
    if (campaignId && campaign?.status !== 'InProgress') return
    setImportError('')
    importMutation.mutate(campaignId || undefined, {
      onSuccess: (data) => {
        setResult(data)
        setStep(2)
        saveImportResult({
          result: data,
          campaignId,
          campaignName: campaign?.title ?? t('contacts.import.campaign.allOption'),
        })
        setSearchParams({ [RESULTS_VIEW_PARAM]: RESULTS_VIEW_VALUE }, { replace: true })
        const needsReview =
          data.failedCount > 0 ||
          data.importedWithWarningsCount > 0 ||
          data.campaignErrors.length > 0 ||
          data.sheets.some((sheet) => !sheet.isSuccess || sheet.warnings.length > 0)

        if (needsReview) {
          toast.warning(
            t('contacts.import.result.reviewToast', {
              imported: data.importedCount,
              failed: data.failedCount,
            }),
          )
        } else if (data.importedCount > 0) {
          toast.success(t('contacts.import.result.successToast', { count: data.importedCount }))
        } else {
          toast.info(
            t('contacts.import.result.noNewContactsToast', {
              duplicates: data.duplicateCount,
            }),
          )
        }
      },
      onError: (error) =>
        setImportError(describeApiError(error, t, 'contacts.import.errors.import')),
    })
  }

  const startAnotherImport = () => {
    setStep(1)
    setResult(null)
    setImportError('')
    clearImportResult()
    setSearchParams({}, { replace: true })
  }

  return (
    <section className="space-y-5">
      <PageHeader
        backTo={paths.clients}
        breadcrumb={t('contacts.import.breadcrumb')}
        title={t('contacts.import.title')}
        description={t('contacts.import.subtitle')}
      />

      <ImportStepper current={step} completed={Boolean(result)} />

      <div className="rounded-2xl border border-border bg-card p-4 shadow-sm sm:p-6">
        <h2 className="mb-4 font-semibold text-card-foreground">
          {step === 1 && t('contacts.import.campaignTitle')}
          {step === 2 && t('contacts.import.resultTitle')}
        </h2>

        {step === 1 && (
          <CampaignStep
            campaignId={campaignId}
            onCampaignChange={changeCampaign}
            campaignOptions={campaignOptions}
            campaign={campaign}
            isCampaignLoading={campaignQuery.isFetching && !campaign}
            campaignError={
              campaignQuery.isError
                ? describeApiError(campaignQuery.error, t, 'contacts.import.errors.campaign')
                : ''
            }
            canManage={canManage}
            onImport={runImport}
            isImporting={importMutation.isPending}
            importError={importError}
            onCancel={() => navigate(paths.clients)}
          />
        )}

        {step === 2 && result && (
          <ResultStep
            result={result}
            campaignId={campaign?.id ?? (campaignId || undefined)}
            campaignName={
              campaign?.title ?? restored?.campaignName ?? t('contacts.import.campaign.allOption')
            }
            onAnother={startAnotherImport}
          />
        )}
      </div>

      {lookupsQuery.isError && (
        <p role="alert" className="text-sm text-slate-500">
          {t('contacts.import.campaign.lookupsError')}
        </p>
      )}
    </section>
  )
}
