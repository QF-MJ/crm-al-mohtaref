import { useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import { AlertCircle, AlertTriangle, Loader2 } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Select, type SelectOption } from '@/components/ui/select'
import { IMPORT_FIELDS } from '../constants'
import type { ImportFieldKey, ImportInspectResult, ImportMapping } from '../types'
import { StepFooter } from './SourceStep'

interface MappingStepProps {
  inspected: ImportInspectResult
  mapping: ImportMapping
  onChange: (field: ImportFieldKey, columnId: string) => void
  onBack: () => void
  onNext: () => void
  isBusy: boolean
  error: string
}

export function MappingStep({
  inspected,
  mapping,
  onChange,
  onBack,
  onNext,
  isBusy,
  error,
}: MappingStepProps) {
  const { t } = useTranslation()

  const columnById = useMemo(
    () => new Map(inspected.columns.map((column) => [column.id, column])),
    [inspected.columns],
  )

  const usedColumns = IMPORT_FIELDS.map((field) => mapping[field.key]).filter(Boolean)
  const duplicateColumns = usedColumns.filter(
    (columnId, index) => usedColumns.indexOf(columnId) !== index,
  )
  const missingRequired = IMPORT_FIELDS.filter((field) => field.required && !mapping[field.key])
  const isValid = duplicateColumns.length === 0 && missingRequired.length === 0

  const optionsFor = (field: ImportFieldKey): SelectOption[] => [
    { value: '', label: t('contacts.import.mapping.ignore') },
    ...inspected.columns.map((column) => ({
      value: column.id,
      label: column.label,
      disabled: IMPORT_FIELDS.some(
        (other) => other.key !== field && mapping[other.key] === column.id,
      ),
    })),
  ]

  return (
    <div className="space-y-5">
      <div className="space-y-1">
        <p className="text-sm text-slate-600">{t('contacts.import.mapping.description')}</p>
      </div>

      <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
        <AlertTriangle aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
        <p className="leading-6">{t('contacts.import.mapping.requiredNote')}</p>
      </div>

      <div className="overflow-x-auto rounded-xl border border-slate-200">
        <table className="w-full min-w-[640px] text-start text-sm">
          <thead className="bg-rose-50/70 text-xs font-semibold text-slate-600">
            <tr>
              <th scope="col" className="px-4 py-3 text-start">
                {t('contacts.import.mapping.column')}
              </th>
              <th scope="col" className="px-4 py-3 text-start">
                {t('contacts.import.mapping.sample')}
              </th>
              <th scope="col" className="px-4 py-3 text-start">
                {t('contacts.import.mapping.field')}
              </th>
              <th scope="col" className="px-4 py-3 text-start">
                {t('contacts.import.mapping.status')}
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 bg-white">
            {IMPORT_FIELDS.map((field) => {
              const columnId = mapping[field.key]
              const column = columnId ? columnById.get(columnId) : undefined
              const isDuplicate = Boolean(columnId) && duplicateColumns.includes(columnId)
              const status = isDuplicate
                ? 'duplicate'
                : columnId
                  ? 'matched'
                  : field.required
                    ? 'missing'
                    : 'ignored'

              return (
                <tr key={field.key} className="align-middle">
                  <td className="px-4 py-3">
                    <Select
                      value={columnId}
                      options={optionsFor(field.key)}
                      onValueChange={(value) => onChange(field.key, value)}
                      className="min-w-[160px]"
                      aria-label={t('contacts.import.mapping.column')}
                    />
                  </td>
                  <td className="px-4 py-3 text-slate-500" dir="auto">
                    {column?.sample || '—'}
                  </td>
                  <td className="px-4 py-3">
                    <span className="font-medium text-slate-800">
                      {t(`contacts.import.mapping.fields.${field.key}`)}
                    </span>
                    {field.required && (
                      <span className="ms-1 text-rose-600" aria-hidden="true">
                        *
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <MappingStatus status={status} />
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>

      {duplicateColumns.length > 0 && (
        <p role="alert" className="flex items-start gap-2 text-sm text-rose-700">
          <AlertCircle aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
          {t('contacts.import.mapping.duplicate')}
        </p>
      )}
      {missingRequired.length > 0 && (
        <p role="alert" className="flex items-start gap-2 text-sm text-amber-700">
          <AlertTriangle aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
          {t('contacts.import.mapping.missingRequired')}
        </p>
      )}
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
        <Button type="button" variant="outline" onClick={onBack} disabled={isBusy}>
          {t('contacts.import.back')}
        </Button>
        <Button type="button" onClick={onNext} disabled={!isValid || isBusy}>
          {isBusy && <Loader2 aria-hidden="true" className="animate-spin" />}
          {t('contacts.import.nextReview')}
        </Button>
      </StepFooter>
    </div>
  )
}

function MappingStatus({ status }: { status: 'matched' | 'ignored' | 'missing' | 'duplicate' }) {
  const { t } = useTranslation()
  if (status === 'matched') {
    return <Badge variant="success">{t('contacts.import.mapping.matched')}</Badge>
  }
  if (status === 'missing') {
    return <Badge variant="danger">{t('contacts.import.mapping.required')}</Badge>
  }
  if (status === 'duplicate') {
    return <Badge variant="danger">{t('contacts.import.mapping.duplicateStatus')}</Badge>
  }
  return <Badge variant="neutral">{t('contacts.import.mapping.ignored')}</Badge>
}
