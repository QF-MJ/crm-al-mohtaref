import { useId, useRef, useState, type DragEvent, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import {
  AlertCircle,
  CheckCircle2,
  Database,
  Download,
  FileSpreadsheet,
  Info,
  Link2,
  Loader2,
  Upload,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select, type SelectOption } from '@/components/ui/select'
import { cn } from '@/lib/utils'
import { ACCEPTED_FILE_EXTENSIONS, downloadImportTemplate, formatFileSize } from '../constants'
import type { ImportInspectResult, ImportSource } from '../types'

interface SourceStepProps {
  source: ImportSource
  onSourceChange: (source: ImportSource) => void
  file: File | null
  onFileSelected: (file: File | null) => void
  inspected: ImportInspectResult | null
  sheetUrl: string
  onSheetUrlChange: (value: string) => void
  onConnectSheet: () => void
  campaignId: string
  onCampaignChange: (value: string) => void
  campaignOptions: SelectOption[]
  isInspecting: boolean
  error: string
  onNext: () => void
  onCancel: () => void
}

export function SourceStep({
  source,
  onSourceChange,
  file,
  onFileSelected,
  inspected,
  sheetUrl,
  onSheetUrlChange,
  onConnectSheet,
  campaignId,
  onCampaignChange,
  campaignOptions,
  isInspecting,
  error,
  onNext,
  onCancel,
}: SourceStepProps) {
  const { t } = useTranslation()
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [dragging, setDragging] = useState(false)
  // نربط التسميات عبر aria بدل تغليف Select/Input بـ label:
  // تغليف عنصر تفاعلي داخل label يعيد تفعيله عند اختيار أي عنصر داخله.
  const sheetInputId = useId()
  const sheetLabelId = useId()
  const campaignLabelId = useId()

  const isFileSource = source === 'file'
  const fileMeta = inspected?.source === 'file' ? inspected.file : undefined
  const sheetMeta = inspected?.source === 'sheet' ? inspected.sheet : undefined
  const sheetConnected = Boolean(sheetMeta)

  const pickFile = (next: File | null) => {
    onFileSelected(next)
    if (fileInputRef.current) fileInputRef.current.value = ''
  }

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault()
    setDragging(false)
    const next = event.dataTransfer.files?.[0]
    if (next) pickFile(next)
  }

  return (
    <div className="space-y-5">
      <div
        role="tablist"
        aria-label={t('contacts.import.sourceTitle')}
        className="inline-flex rounded-xl bg-slate-100 p-1"
      >
        <SourceTab
          active={isFileSource}
          onClick={() => onSourceChange('file')}
          icon={<Database aria-hidden="true" className="size-4" />}
          label={t('contacts.import.tabs.file')}
        />
        <SourceTab
          active={!isFileSource}
          onClick={() => onSourceChange('sheet')}
          icon={<Link2 aria-hidden="true" className="size-4" />}
          label={t('contacts.import.tabs.sheet')}
        />
      </div>

      {isFileSource ? (
        <div role="tabpanel" aria-label={t('contacts.import.tabs.file')} className="space-y-4">
          <p className="text-sm text-slate-600">{t('contacts.import.file.modeHint')}</p>
          <div
            onDragOver={(event) => {
              event.preventDefault()
              setDragging(true)
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={handleDrop}
            className={cn(
              'flex flex-col items-center gap-3 rounded-2xl border-2 border-dashed px-4 py-10 text-center transition-colors',
              dragging
                ? 'border-teal-600 bg-teal-50'
                : 'border-teal-600/40 bg-teal-50/40 hover:border-teal-600/70 hover:bg-teal-50/70',
            )}
          >
            <span className="grid size-11 place-items-center rounded-full bg-white text-teal-700 shadow-sm">
              <Upload aria-hidden="true" className="size-5" />
            </span>
            <div>
              <p className="font-medium text-slate-800">{t('contacts.import.file.dropTitle')}</p>
              <p className="mt-1 text-xs text-slate-500">{t('contacts.import.file.formats')}</p>
            </div>
            <input
              ref={fileInputRef}
              type="file"
              accept={ACCEPTED_FILE_EXTENSIONS.join(',')}
              className="sr-only"
              tabIndex={-1}
              aria-hidden="true"
              onChange={(event) => pickFile(event.target.files?.[0] ?? null)}
            />
            <Button
              type="button"
              variant="outline"
              onClick={() => fileInputRef.current?.click()}
              disabled={isInspecting}
            >
              {isInspecting ? (
                <Loader2 aria-hidden="true" className="animate-spin" />
              ) : (
                <Upload aria-hidden="true" />
              )}
              {isInspecting ? t('contacts.import.file.reading') : t('contacts.import.file.choose')}
            </Button>
            <p className="text-[11px] text-slate-400">{t('contacts.import.file.hint')}</p>
          </div>

          {file && (
            <div className="flex items-center gap-3 rounded-xl border border-rose-100 bg-rose-50/60 px-3 py-3">
              <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-white text-rose-500 shadow-sm">
                <FileSpreadsheet aria-hidden="true" className="size-4" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-slate-800" dir="auto">
                  {file.name}
                </p>
                <p className="mt-0.5 text-xs text-slate-500">
                  {fileMeta
                    ? t('contacts.import.file.meta', {
                        rows: inspected?.totalRows ?? 0,
                        columns: inspected?.columns.length ?? 0,
                      })
                    : formatFileSize(file.size)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => pickFile(null)}
                className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-600 transition-colors hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
              >
                {t('contacts.import.file.remove')}
              </button>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
            <button
              type="button"
              onClick={downloadImportTemplate}
              className="inline-flex items-center gap-1.5 font-medium text-teal-800 underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
            >
              <Download aria-hidden="true" className="size-4" />
              {t('contacts.import.file.template')}
            </button>
            <span className="text-xs text-slate-400">{t('contacts.import.file.templateHint')}</span>
          </div>
        </div>
      ) : (
        <div role="tabpanel" aria-label={t('contacts.import.tabs.sheet')} className="space-y-4">
          <p className="text-sm text-slate-600">{t('contacts.import.sheet.modeHint')}</p>
          <div className="space-y-1.5">
            <label
              id={sheetLabelId}
              htmlFor={sheetInputId}
              className="block text-xs font-medium text-slate-500"
            >
              {t('contacts.import.sheet.label')}
            </label>
            <div className="flex flex-col gap-2 sm:flex-row">
              <Input
                id={sheetInputId}
                dir="ltr"
                type="url"
                inputMode="url"
                value={sheetUrl}
                onChange={(event) => onSheetUrlChange(event.target.value)}
                placeholder={t('contacts.import.sheet.placeholder')}
                className="h-10 flex-1 text-start"
                aria-invalid={Boolean(error) || undefined}
              />
              <Button
                type="button"
                variant="outline"
                className="h-10 shrink-0"
                onClick={onConnectSheet}
                disabled={isInspecting || !sheetUrl.trim()}
              >
                {isInspecting ? (
                  <Loader2 aria-hidden="true" className="animate-spin" />
                ) : (
                  <Link2 aria-hidden="true" />
                )}
                {isInspecting
                  ? t('contacts.import.sheet.connecting')
                  : t('contacts.import.sheet.connect')}
              </Button>
            </div>
          </div>

          {sheetConnected && (
            <div className="rounded-xl border border-teal-100 bg-teal-50/60 p-3">
              <BadgeLine icon={<CheckCircle2 aria-hidden="true" className="size-4" />}>
                {t('contacts.import.sheet.connected')}
              </BadgeLine>
              <dl className="mt-3 grid gap-2 text-xs text-slate-600 sm:grid-cols-3">
                <MetaItem
                  label={t('contacts.import.sheet.title')}
                  value={sheetMeta?.title ?? '—'}
                />
                <MetaItem
                  label={t('contacts.import.sheet.rowsLabel')}
                  value={String(inspected?.totalRows ?? 0)}
                />
                <MetaItem
                  label={t('contacts.import.sheet.columnsLabel')}
                  value={String(inspected?.columns.length ?? 0)}
                />
              </dl>
            </div>
          )}

          <p className="flex items-start gap-2 text-xs leading-6 text-slate-500">
            <Info aria-hidden="true" className="mt-1 size-3.5 shrink-0 text-slate-400" />
            {t('contacts.import.sheet.hint')}
          </p>
        </div>
      )}

      <div className="space-y-1.5">
        <span id={campaignLabelId} className="block text-xs font-medium text-slate-500">
          {t('contacts.import.campaign.label')}
        </span>
        <Select
          aria-labelledby={campaignLabelId}
          className="mt-1.5"
          value={campaignId}
          options={campaignOptions}
          onValueChange={onCampaignChange}
        />
        <p className="text-xs text-slate-400">{t('contacts.import.campaign.hint')}</p>
      </div>

      {error && (
        <p
          role="alert"
          className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2.5 text-sm text-rose-800"
        >
          <AlertCircle aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
          {error}
        </p>
      )}

      <StepFooter>
        <Button type="button" variant="outline" onClick={onCancel}>
          {t('contacts.import.cancel')}
        </Button>
        <Button
          type="button"
          onClick={onNext}
          disabled={isInspecting || (isFileSource ? !file : !sheetUrl.trim())}
        >
          {isInspecting && <Loader2 aria-hidden="true" className="animate-spin" />}
          {t('contacts.import.nextMapping')}
        </Button>
      </StepFooter>
    </div>
  )
}

function SourceTab({
  active,
  onClick,
  icon,
  label,
}: {
  active: boolean
  onClick: () => void
  icon: ReactNode
  label: string
}) {
  return (
    <button
      type="button"
      role="tab"
      aria-selected={active}
      onClick={onClick}
      className={cn(
        'inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50',
        active ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-700',
      )}
    >
      {icon}
      {label}
    </button>
  )
}

function MetaItem({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0">
      <dt className="text-slate-400">{label}</dt>
      <dd className="mt-0.5 truncate font-medium text-slate-700" dir="auto" title={value}>
        {value}
      </dd>
    </div>
  )
}

export function BadgeLine({ icon, children }: { icon: ReactNode; children: ReactNode }) {
  return (
    <p className="inline-flex items-center gap-1.5 rounded-full bg-white px-2.5 py-1 text-xs font-medium text-teal-800 ring-1 ring-inset ring-teal-200">
      {icon}
      {children}
    </p>
  )
}

export function StepFooter({ children }: { children: ReactNode }) {
  return (
    <div className="flex flex-wrap items-center justify-end gap-2 border-t border-slate-100 pt-4">
      {children}
    </div>
  )
}
