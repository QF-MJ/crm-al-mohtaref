import { useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { ArrowRight } from 'lucide-react'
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
import { ConfirmStep } from '../components/ConfirmStep'
import { ImportStepper, type ImportStep } from '../components/ImportStepper'
import { MappingStep } from '../components/MappingStep'
import { ResultStep } from '../components/ResultStep'

export function ImportCustomersPage() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const access = useAccess()
  const lookupsQuery = useImportLookups()
  const importMutation = useImportContacts()

  const [step, setStep] = useState<ImportStep>(1)
  const [campaignId, setCampaignId] = useState('')
  const [result, setResult] = useState<ImportResult | null>(null)
  const [importError, setImportError] = useState('')

  const campaignQuery = useCampaign(campaignId || undefined)
  const campaign = campaignQuery.data
  // ربط الملف والأسئلة من صلاحيات التسويق (UpdateSpreadsheet/SyncSheets/UpdateQuestion)
  const canManage = access.can('campaigns.manage')

  const campaigns = lookupsQuery.data?.campaigns
  const campaignOptions = useMemo<SelectOption[]>(
    () => [
      { value: '', label: t('contacts.import.campaign.placeholder'), disabled: true },
      ...(campaigns ?? []).map((item) => ({ value: String(item.id), label: item.name })),
    ],
    [campaigns, t],
  )

  const changeCampaign = (value: string) => {
    setCampaignId(value)
    setImportError('')
  }

  const runImport = () => {
    if (!campaign) return
    setImportError('')
    importMutation.mutate(campaign.id, {
      onSuccess: (data) => {
        setResult(data)
        setStep(4)
        toast.success(t('contacts.import.result.successToast', { count: data.importedCount }))
      },
      onError: (error) =>
        setImportError(describeApiError(error, t, 'contacts.import.errors.import')),
    })
  }

  const startAnotherImport = () => {
    setStep(1)
    setResult(null)
    setImportError('')
  }

  return (
    <section className="space-y-5">
      <PageHeader
        breadcrumb={t('contacts.import.breadcrumb')}
        title={t('contacts.import.title')}
        description={t('contacts.import.subtitle')}
        actions={
          step !== 4 ? (
            <Link
              to={paths.clients}
              className="inline-flex h-9 items-center gap-2 rounded-lg border bg-background px-4 text-sm font-medium transition-colors hover:bg-accent hover:text-accent-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
            >
              <ArrowRight aria-hidden="true" className="size-4" />
              {t('contacts.import.backToClients')}
            </Link>
          ) : null
        }
      />

      <ImportStepper current={step} />

      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
        <h2 className="mb-4 font-semibold text-slate-900">
          {step === 1 && t('contacts.import.campaignTitle')}
          {step === 2 && t('contacts.import.mappingTitle')}
          {step === 3 && t('contacts.import.confirmTitle')}
          {step === 4 && t('contacts.import.resultTitle')}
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
            onNext={() => setStep(2)}
            onCancel={() => navigate(paths.clients)}
          />
        )}

        {step === 2 && campaign && (
          <MappingStep
            sheets={campaign.sheets}
            tags={lookupsQuery.data?.tags ?? []}
            fields={lookupsQuery.data?.fields ?? []}
            canManage={canManage}
            onBack={() => setStep(1)}
            onNext={() => setStep(3)}
          />
        )}

        {step === 3 && campaign && (
          <ConfirmStep
            campaign={campaign}
            onBack={() => setStep(2)}
            onImport={runImport}
            isImporting={importMutation.isPending}
            error={importError}
          />
        )}

        {step === 4 && result && campaign && (
          <ResultStep
            result={result}
            campaignId={campaign.id}
            campaignName={campaign.title}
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
