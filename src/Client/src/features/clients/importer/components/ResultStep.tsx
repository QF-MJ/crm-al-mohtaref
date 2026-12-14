import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import type { ReactNode } from 'react'
import { AlertTriangle, CheckCircle2, Download, FileSpreadsheet, RefreshCw } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { paths } from '@/app/router/paths'
import { downloadErrorRows } from '../constants'
import type { ImportResult, SheetImportSummary } from '../types'
import { Notice } from './StepParts'

interface ResultStepProps {
  result: ImportResult
  campaignId?: string
  campaignName: string
  onAnother: () => void
}

export function ResultStep({ result, campaignId, campaignName, onAnother }: ResultStepProps) {
  const { t } = useTranslation()
  const clientsUrl = campaignId ? `${paths.clients}?campaignId=${encodeURIComponent(campaignId)}` : paths.clients
  const hasRowErrors = result.sheets.some((sheet) => sheet.rowErrors.length > 0)
  const hasProblems =
    result.failedCount > 0 ||
    result.campaignErrors.length > 0 ||
    result.sheets.some((sheet) => !sheet.isSuccess)

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <div className="flex flex-col items-center gap-3 rounded-2xl border border-slate-200 bg-white px-5 py-8 text-center shadow-sm">
        <span
          className={
            hasProblems
              ? 'grid size-14 place-items-center rounded-full bg-amber-50 text-amber-600'
              : 'grid size-14 place-items-center rounded-full bg-teal-50 text-teal-600'
          }
        >
          {hasProblems ? (
            <AlertTriangle aria-hidden="true" className="size-7" />
          ) : (
            <CheckCircle2 aria-hidden="true" className="size-7" />
          )}
        </span>
        <h2 className="text-xl font-bold text-slate-900">
          {t('contacts.import.result.title', { count: result.importedCount })}
        </h2>

        <dl className="mt-2 w-full divide-y divide-slate-100 rounded-xl bg-slate-50/60 px-4 text-start text-sm">
          <SummaryRow label={t('contacts.import.result.campaign')} value={campaignName} />
          <SummaryRow
            label={t('contacts.import.result.sheets')}
            value={<span className="tabular-nums">{result.sheetsProcessed}</span>}
          />
          <SummaryRow
            label={t('contacts.import.result.failed')}
            value={
              <span className="inline-flex flex-wrap items-center justify-end gap-2">
                <span className="tabular-nums">{result.failedCount}</span>
                {hasRowErrors && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="h-7 bg-white text-xs"
                    onClick={() =>
                      downloadErrorRows(result.sheets, [
                        t('contacts.import.result.columns.sheet'),
                        t('contacts.import.result.columns.row'),
                        t('contacts.import.result.columns.identifier'),
                        t('contacts.import.result.columns.issue'),
                      ])
                    }
                  >
                    <Download aria-hidden="true" className="size-3.5" />
                    {t('contacts.import.result.downloadErrors')}
                  </Button>
                )}
              </span>
            }
          />
        </dl>

        {result.campaignErrors.map((error) => (
          <Notice key={error.campaignId} tone="error" className="w-full text-start">
            {error.message}
          </Notice>
        ))}

        <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
          <Button type="button" variant="outline" onClick={onAnother}>
            <RefreshCw aria-hidden="true" />
            {t('contacts.import.result.another')}
          </Button>
          <Link
            to={paths.clients}
            className="inline-flex h-9 items-center justify-center gap-2 rounded-lg border bg-background px-4 text-sm font-medium transition-colors hover:bg-accent hover:text-accent-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
          >
            <FileSpreadsheet aria-hidden="true" className="size-4" />
            {t('contacts.import.result.view')}
          </Link>
          <Link
            to={clientsUrl}
            className="inline-flex h-9 items-center justify-center rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
          >
            {campaignId ? t('contacts.import.result.filter') : t('contacts.import.result.view')}
          </Link>
        </div>
      </div>

      {result.sheets.length > 0 && (
        <ul className="space-y-3">
          {result.sheets.map((sheet) => (
            <SheetResult key={sheet.sheetId} sheet={sheet} />
          ))}
        </ul>
      )}
    </div>
  )
}

const VISIBLE_ROW_ERRORS = 5

function SheetResult({ sheet }: { sheet: SheetImportSummary }) {
  const { t } = useTranslation()
  const hidden = sheet.rowErrors.length - VISIBLE_ROW_ERRORS

  return (
    <li className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="font-medium text-slate-800" dir="auto">
          {sheet.sheetName || t('contacts.import.result.unnamedSheet')}
        </p>
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="success">
            {t('contacts.import.result.importedBadge', { count: sheet.importedCount })}
          </Badge>
          {sheet.failedCount > 0 && (
            <Badge variant="danger">
              {t('contacts.import.result.failedBadge', { count: sheet.failedCount })}
            </Badge>
          )}
        </div>
      </div>

      {!sheet.isSuccess && (
        <Notice tone="error">
          {sheet.errorMessage || t('contacts.import.result.sheetFailed')}
        </Notice>
      )}

      {sheet.rowErrors.length > 0 && (
        <div className="overflow-x-auto rounded-xl border border-slate-200">
          <table className="w-full min-w-[480px] text-start text-sm">
            <thead className="bg-slate-50/70 text-xs font-semibold text-slate-600">
              <tr>
                <th scope="col" className="px-4 py-2.5 text-start">
                  {t('contacts.import.result.columns.row')}
                </th>
                <th scope="col" className="px-4 py-2.5 text-start">
                  {t('contacts.import.result.columns.identifier')}
                </th>
                <th scope="col" className="px-4 py-2.5 text-start">
                  {t('contacts.import.result.columns.issue')}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {sheet.rowErrors.slice(0, VISIBLE_ROW_ERRORS).map((error, index) => (
                <tr key={`${error.rowNumber}-${index}`}>
                  <td className="px-4 py-2.5 tabular-nums text-slate-600">{error.rowNumber}</td>
                  <td className="px-4 py-2.5 text-slate-700" dir="auto">
                    {error.identifier || '—'}
                  </td>
                  <td className="px-4 py-2.5 text-rose-700" dir="auto">
                    {error.message}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {hidden > 0 && (
        <p className="text-xs text-slate-500">
          {t('contacts.import.result.moreErrors', { count: hidden })}
        </p>
      )}
    </li>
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
