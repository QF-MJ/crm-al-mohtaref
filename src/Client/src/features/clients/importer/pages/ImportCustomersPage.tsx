import { useMemo, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { ArrowRight } from 'lucide-react'
import { PageHeader } from '@/components/common/PageHeader'
import type { SelectOption } from '@/components/ui/select'
import { paths } from '@/app/router/paths'
import { describeApiError } from '@/api/errors'
import { useContactLookups } from '@/features/lookups'
import { importCustomers, inspectImport, reviewImport } from '../api/import.api'
import {
  EMPTY_MAPPING,
  IMPORT_FIELDS,
  isAcceptedFile,
  isGoogleSheetUrl,
  MAX_FILE_SIZE,
} from '../constants'
import type {
  ImportFieldKey,
  ImportInspectResult,
  ImportMapping,
  ImportResult,
  ImportReviewResult,
  ImportSource,
} from '../types'
import { ImportStepper, type ImportStep } from '../components/ImportStepper'
import { MappingStep } from '../components/MappingStep'
import { ResultStep } from '../components/ResultStep'
import { ReviewStep } from '../components/ReviewStep'
import { SourceStep } from '../components/SourceStep'

type BusyState = 'inspect' | 'review' | 'import' | null

export function ImportCustomersPage() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const lookupsQuery = useContactLookups()
  const inspectSeq = useRef(0)

  const [step, setStep] = useState<ImportStep>(1)
  const [source, setSource] = useState<ImportSource>('file')
  const [file, setFile] = useState<File | null>(null)
  const [sheetUrl, setSheetUrl] = useState('')
  const [campaignId, setCampaignId] = useState('')
  const [inspected, setInspected] = useState<ImportInspectResult | null>(null)
  const [mapping, setMapping] = useState<ImportMapping>(EMPTY_MAPPING)
  const [review, setReview] = useState<ImportReviewResult | null>(null)
  const [result, setResult] = useState<ImportResult | null>(null)
  const [busy, setBusy] = useState<BusyState>(null)
  const [error, setError] = useState('')

  const campaigns = lookupsQuery.data?.campaigns
  const campaignOptions = useMemo<SelectOption[]>(
    () => [
      { value: '', label: t('contacts.import.campaign.none') },
      ...(campaigns ?? []).map((campaign) => ({
        value: String(campaign.id),
        label: campaign.name,
      })),
    ],
    [campaigns, t],
  )
  const campaignName = campaignId
    ? campaigns?.find((campaign) => String(campaign.id) === campaignId)?.name
    : undefined

  const applyInspection = (data: ImportInspectResult) => {
    setInspected(data)
    setMapping({ ...EMPTY_MAPPING, ...data.suggestedMapping })
  }

  const inspectFile = async (next: File): Promise<ImportInspectResult | null> => {
    const runId = ++inspectSeq.current
    setBusy('inspect')
    setError('')
    try {
      const data = await inspectImport({
        source: 'file',
        file: next,
        campaignId: campaignId || undefined,
      })
      if (runId !== inspectSeq.current) return null
      applyInspection(data)
      return data
    } catch (inspectError) {
      if (runId === inspectSeq.current) {
        setError(describeApiError(inspectError, t, 'contacts.import.errors.inspect'))
        setInspected(null)
      }
      return null
    } finally {
      if (runId === inspectSeq.current) setBusy(null)
    }
  }

  const inspectSheet = async (): Promise<ImportInspectResult | null> => {
    if (!isGoogleSheetUrl(sheetUrl)) {
      setError(t('contacts.import.sheet.invalid'))
      return null
    }
    const runId = ++inspectSeq.current
    setBusy('inspect')
    setError('')
    try {
      const data = await inspectImport({
        source: 'sheet',
        sheetUrl: sheetUrl.trim(),
        campaignId: campaignId || undefined,
      })
      if (runId !== inspectSeq.current) return null
      applyInspection(data)
      return data
    } catch (inspectError) {
      if (runId === inspectSeq.current) {
        setError(describeApiError(inspectError, t, 'contacts.import.errors.inspect'))
        setInspected(null)
      }
      return null
    } finally {
      if (runId === inspectSeq.current) setBusy(null)
    }
  }

  const handleFileSelected = (next: File | null) => {
    inspectSeq.current += 1
    setInspected(null)
    setReview(null)
    setError('')
    setBusy(null)

    if (!next) {
      setFile(null)
      return
    }
    if (!isAcceptedFile(next)) {
      setFile(null)
      setError(t('contacts.import.file.invalidType'))
      return
    }
    if (next.size > MAX_FILE_SIZE) {
      setFile(null)
      setError(t('contacts.import.file.tooLarge'))
      return
    }
    setFile(next)
    void inspectFile(next)
  }

  const handleSheetUrlChange = (value: string) => {
    inspectSeq.current += 1
    setSheetUrl(value)
    setInspected(null)
    setReview(null)
    setBusy(null)
    setError('')
  }

  const handleSourceChange = (next: ImportSource) => {
    if (next === source) return
    inspectSeq.current += 1
    setSource(next)
    setFile(null)
    setSheetUrl('')
    setInspected(null)
    setMapping(EMPTY_MAPPING)
    setReview(null)
    setBusy(null)
    setError('')
  }

  const goToMapping = async () => {
    setError('')
    if (source === 'file') {
      if (!file) return
      const data = inspected ?? (await inspectFile(file))
      if (data) setStep(2)
      return
    }
    if (inspected?.source === 'sheet') {
      setStep(2)
      return
    }
    const data = await inspectSheet()
    if (data) setStep(2)
  }

  const mappingIsValid = () => {
    const used = IMPORT_FIELDS.map((field) => mapping[field.key]).filter(Boolean)
    const hasDuplicates = new Set(used).size !== used.length
    const missingRequired = IMPORT_FIELDS.some((field) => field.required && !mapping[field.key])
    return !hasDuplicates && !missingRequired
  }

  const goToReview = async () => {
    if (!inspected || !mappingIsValid()) return
    setBusy('review')
    setError('')
    try {
      const data = await reviewImport({
        token: inspected.token,
        mapping,
        campaignId: campaignId || undefined,
      })
      setReview(data)
      setStep(3)
    } catch (reviewError) {
      setError(describeApiError(reviewError, t, 'contacts.import.errors.review'))
    } finally {
      setBusy(null)
    }
  }

  const confirmImport = async () => {
    if (!inspected || !review) return
    setBusy('import')
    setError('')
    try {
      const data = await importCustomers({
        token: inspected.token,
        mapping,
        campaignId: campaignId || undefined,
      })
      setResult(data)
      setStep(4)
      toast.success(t('contacts.import.result.successToast', { count: data.importedCount }))
      void queryClient.invalidateQueries({ queryKey: ['contacts'] })
    } catch (importError) {
      setError(describeApiError(importError, t, 'contacts.import.errors.import'))
    } finally {
      setBusy(null)
    }
  }

  const startAnotherImport = () => {
    inspectSeq.current += 1
    setStep(1)
    setFile(null)
    setSheetUrl('')
    setInspected(null)
    setMapping(EMPTY_MAPPING)
    setReview(null)
    setResult(null)
    setBusy(null)
    setError('')
  }

  const updateMapping = (field: ImportFieldKey, columnId: string) => {
    setMapping((current) => ({ ...current, [field]: columnId }))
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
          {step === 1 && t('contacts.import.sourceTitle')}
          {step === 2 && t('contacts.import.mappingTitle')}
          {step === 3 && t('contacts.import.reviewTitle')}
          {step === 4 && t('contacts.import.resultTitle')}
        </h2>

        {step === 1 && (
          <SourceStep
            source={source}
            onSourceChange={handleSourceChange}
            file={file}
            onFileSelected={handleFileSelected}
            inspected={inspected}
            sheetUrl={sheetUrl}
            onSheetUrlChange={handleSheetUrlChange}
            onConnectSheet={() => void inspectSheet()}
            campaignId={campaignId}
            onCampaignChange={setCampaignId}
            campaignOptions={campaignOptions}
            isInspecting={busy === 'inspect'}
            error={error}
            onNext={() => void goToMapping()}
            onCancel={() => navigate(paths.clients)}
          />
        )}

        {step === 2 && inspected && (
          <MappingStep
            inspected={inspected}
            mapping={mapping}
            onChange={updateMapping}
            onBack={() => {
              setError('')
              setStep(1)
            }}
            onNext={() => void goToReview()}
            isBusy={busy === 'review'}
            error={error}
          />
        )}

        {step === 3 && review && (
          <ReviewStep
            review={review}
            onBack={() => {
              setError('')
              setStep(2)
            }}
            onImport={() => void confirmImport()}
            isImporting={busy === 'import'}
            error={error}
          />
        )}

        {step === 4 && result && (
          <ResultStep
            result={result}
            campaignId={campaignId || undefined}
            campaignName={campaignName}
            onAnother={startAnotherImport}
          />
        )}
      </div>

      {lookupsQuery.isError && (
        <p role="alert" className="text-sm text-slate-500">
          {t('contacts.import.campaign.campaignLookupsError')}
        </p>
      )}
    </section>
  )
}
