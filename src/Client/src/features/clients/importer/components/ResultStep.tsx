import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import type { ReactNode } from 'react'
import {
  AlertTriangle,
  CheckCircle2,
  CircleAlert,
  Download,
  FileSpreadsheet,
  Layers,
  RefreshCw,
  Rows3,
} from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { paths } from '@/app/router/paths'
import { cn } from '@/lib/utils'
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
  const clientsUrl = campaignId
    ? `${paths.clients}?campaignId=${encodeURIComponent(campaignId)}`
    : paths.clients

  const hasRowErrors = result.sheets.some((sheet) => sheet.rowErrors.length > 0)
  const sheetIssues = result.sheets.filter(
    (sheet) => !sheet.isSuccess || sheet.failedCount > 0,
  ).length
  const hasProblems =
    result.failedCount > 0 ||
    result.campaignErrors.length > 0 ||
    result.sheets.some((sheet) => !sheet.isSuccess)
  const hasImports = result.importedCount > 0

  const totalRows = result.importedCount + result.failedCount
  const importedPct =
    totalRows > 0 ? (result.importedCount / totalRows) * 100 : hasImports ? 100 : 0
  const failedPct = totalRows > 0 ? (result.failedCount / totalRows) * 100 : 0

  const title = hasImports
    ? t('contacts.import.result.title', { count: result.importedCount })
    : hasProblems
      ? t('contacts.import.result.titleNoImports')
      : t('contacts.import.result.titleEmpty')

  return (
    <div className="mx-auto max-w-5xl space-y-5">
      {/* Hero summary */}
      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-200 bg-[linear-gradient(135deg,#0f766e_0%,#115e59_45%,#1e3a5f_100%)] px-5 py-6 text-white sm:px-6">
          <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
            <div className="min-w-0">
              <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-teal-100/80">
                {t('contacts.import.result.kicker')}
              </p>
              <h2 className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">{title}</h2>
              <p className="mt-2 max-w-2xl text-sm text-teal-50/85">
                {hasProblems
                  ? t('contacts.import.result.subtitleProblems')
                  : t('contacts.import.result.subtitleSuccess')}
              </p>

              <div className="mt-4 flex flex-wrap items-center gap-2 text-xs">
                <MetaPill
                  icon={<Layers aria-hidden="true" className="size-3.5" />}
                  label={t('contacts.import.result.campaign')}
                  value={campaignName}
                />
                <MetaPill
                  icon={
                    hasProblems ? (
                      <CircleAlert aria-hidden="true" className="size-3.5" />
                    ) : (
                      <CheckCircle2 aria-hidden="true" className="size-3.5" />
                    )
                  }
                  label={t('contacts.import.result.statusLabel')}
                  value={
                    hasProblems
                      ? t('contacts.import.result.statusProblems')
                      : t('contacts.import.result.statusSuccess')
                  }
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 lg:justify-end">
              <Button
                type="button"
                variant="outline"
                onClick={onAnother}
                className="border-white/20 bg-white/10 text-white hover:bg-white/15 hover:text-white"
              >
                <RefreshCw aria-hidden="true" />
                {t('contacts.import.result.another')}
              </Button>
              <Link
                to={clientsUrl}
                className="inline-flex h-9 items-center justify-center gap-2 rounded-lg bg-white px-4 text-sm font-medium text-teal-900 transition-colors hover:bg-teal-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60"
              >
                <FileSpreadsheet aria-hidden="true" className="size-4" />
                {campaignId ? t('contacts.import.result.filter') : t('contacts.import.result.view')}
              </Link>
            </div>
          </div>
        </div>

        <div className="space-y-5 px-5 py-5 sm:px-6">
          {/* KPI cards */}
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              label={t('contacts.import.result.importedLabel')}
              value={result.importedCount}
              note={t('contacts.import.result.importedNote')}
              tone="teal"
            />
            <StatCard
              label={t('contacts.import.result.failedLabel')}
              value={result.failedCount}
              note={t('contacts.import.result.failedNote')}
              tone={result.failedCount > 0 ? 'rose' : 'slate'}
            />
            <StatCard
              label={t('contacts.import.result.sheetsLabel')}
              value={result.sheetsProcessed}
              note={t('contacts.import.result.sheetsNote')}
              tone="sky"
            />
            <StatCard
              label={t('contacts.import.result.issuesLabel')}
              value={sheetIssues + result.campaignErrors.length}
              note={t('contacts.import.result.issuesNote')}
              tone={hasProblems ? 'amber' : 'slate'}
            />
          </div>

          {/* Distribution + summary */}
          <div className="grid gap-4 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
            <div className="rounded-xl border border-slate-200 bg-slate-50/50 p-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-sm font-semibold text-slate-800">
                    {t('contacts.import.result.distributionTitle')}
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    {t('contacts.import.result.distributionHint')}
                  </p>
                </div>
                <span className="rounded-full bg-white px-2.5 py-1 text-xs font-medium text-slate-600 ring-1 ring-slate-200">
                  {t('contacts.import.result.totalRows', { count: totalRows })}
                </span>
              </div>

              <div className="mt-4">
                <div
                  className="flex h-3 overflow-hidden rounded-full bg-slate-200"
                  role="img"
                  aria-label={t('contacts.import.result.distributionAria', {
                    imported: result.importedCount,
                    failed: result.failedCount,
                  })}
                >
                  <div
                    className="h-full bg-teal-500 transition-[width]"
                    style={{ width: `${importedPct}%` }}
                  />
                  <div
                    className="h-full bg-rose-400 transition-[width]"
                    style={{ width: `${failedPct}%` }}
                  />
                </div>

                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  <DistributionRow
                    color="bg-teal-500"
                    label={t('contacts.import.result.importedLabel')}
                    value={result.importedCount}
                    percent={importedPct}
                  />
                  <DistributionRow
                    color="bg-rose-400"
                    label={t('contacts.import.result.failedLabel')}
                    value={result.failedCount}
                    percent={failedPct}
                  />
                </div>
              </div>
            </div>

            <dl className="grid gap-3 rounded-xl border border-slate-200 bg-white p-4 text-sm">
              <SummaryRow label={t('contacts.import.result.campaign')} value={campaignName} />
              <SummaryRow
                label={t('contacts.import.result.sheetsProcessed')}
                value={<span className="tabular-nums">{result.sheetsProcessed}</span>}
              />
              <SummaryRow
                label={t('contacts.import.result.importedLabel')}
                value={<span className="tabular-nums text-teal-700">{result.importedCount}</span>}
              />
              <SummaryRow
                label={t('contacts.import.result.failedLabel')}
                value={
                  <span
                    className={cn(
                      'tabular-nums',
                      result.failedCount > 0 ? 'text-rose-700' : 'text-slate-700',
                    )}
                  >
                    {result.failedCount}
                  </span>
                }
              />
            </dl>
          </div>

          {hasRowErrors && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50/70 px-4 py-3">
              <div className="min-w-0">
                <p className="text-sm font-medium text-amber-900">
                  {t('contacts.import.result.failedRowsTitle')}
                </p>
                <p className="text-xs text-amber-800/80">
                  {t('contacts.import.result.failedRowsHint')}
                </p>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="border-amber-200 bg-white text-amber-900 hover:bg-amber-50"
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
            </div>
          )}

          {result.campaignErrors.length > 0 && (
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-semibold text-slate-800">
                  {t('contacts.import.result.campaignErrorsTitle')}
                </h3>
                <span className="text-xs text-slate-500">
                  {t('contacts.import.result.countItems', { count: result.campaignErrors.length })}
                </span>
              </div>
              <div className="grid gap-3 md:grid-cols-2">
                {result.campaignErrors.map((error, index) => (
                  <div
                    key={error.campaignId || `campaign-error-${index}`}
                    className="rounded-xl border border-rose-200 bg-rose-50/50 p-4"
                  >
                    <div className="flex items-start gap-3">
                      <span className="mt-0.5 grid size-8 shrink-0 place-items-center rounded-lg bg-white text-rose-600 ring-1 ring-rose-200">
                        <AlertTriangle aria-hidden="true" className="size-4" />
                      </span>
                      <div className="min-w-0">
                        <p className="font-medium text-slate-900" dir="auto">
                          {error.campaignTitle || t('contacts.import.result.unknownCampaign')}
                        </p>
                        <p className="mt-1 text-sm text-rose-800" dir="auto">
                          {error.message || t('contacts.import.result.unknownError')}
                        </p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Sheets */}
      {result.sheets.length > 0 && (
        <section className="space-y-3">
          <div className="flex flex-wrap items-end justify-between gap-2 px-1">
            <div>
              <h3 className="text-sm font-semibold text-slate-900">
                {t('contacts.import.result.sheetsDetailsTitle')}
              </h3>
              <p className="mt-1 text-xs text-slate-500">
                {t('contacts.import.result.sheetsDetailsHint')}
              </p>
            </div>
            <span className="rounded-full bg-white px-2.5 py-1 text-xs font-medium text-slate-600 ring-1 ring-slate-200">
              {t('contacts.import.result.sheetsCount', { count: result.sheets.length })}
            </span>
          </div>

          <ul className="grid gap-4 xl:grid-cols-2">
            {result.sheets.map((sheet) => (
              <SheetResult key={sheet.sheetId} sheet={sheet} />
            ))}
          </ul>
        </section>
      )}
    </div>
  )
}

const VISIBLE_ROW_ERRORS = 5

function SheetResult({ sheet }: { sheet: SheetImportSummary }) {
  const { t } = useTranslation()
  const hidden = sheet.rowErrors.length - VISIBLE_ROW_ERRORS
  const total = sheet.importedCount + sheet.failedCount
  const importedPct = total > 0 ? (sheet.importedCount / total) * 100 : sheet.isSuccess ? 100 : 0
  const failedPct = total > 0 ? (sheet.failedCount / total) * 100 : 0
  const hasIssues = !sheet.isSuccess || sheet.failedCount > 0

  return (
    <li className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      <div className="border-b border-slate-100 px-4 py-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-slate-100 text-slate-500">
                <FileSpreadsheet aria-hidden="true" className="size-4" />
              </span>
              <div className="min-w-0">
                <p className="truncate font-semibold text-slate-800" dir="auto">
                  {sheet.sheetName || t('contacts.import.result.unnamedSheet')}
                </p>
                <p className="text-xs text-slate-500">
                  {hasIssues
                    ? t('contacts.import.result.sheetHasIssues')
                    : t('contacts.import.result.sheetSuccess')}
                </p>
              </div>
            </div>
          </div>
          <span
            className={cn(
              'inline-flex items-center rounded-full px-2.5 py-1 text-[11px] font-medium ring-1 ring-inset',
              hasIssues
                ? 'bg-amber-50 text-amber-800 ring-amber-200'
                : 'bg-teal-50 text-teal-800 ring-teal-200',
            )}
          >
            {hasIssues
              ? t('contacts.import.result.statusProblems')
              : t('contacts.import.result.statusSuccess')}
          </span>
        </div>

        <div className="mt-4">
          <div
            className="flex h-2.5 overflow-hidden rounded-full bg-slate-100"
            role="img"
            aria-label={t('contacts.import.result.sheetDistributionAria', {
              sheet: sheet.sheetName || t('contacts.import.result.unnamedSheet'),
              imported: sheet.importedCount,
              failed: sheet.failedCount,
            })}
          >
            <div className="h-full bg-teal-500" style={{ width: `${importedPct}%` }} />
            <div className="h-full bg-rose-400" style={{ width: `${failedPct}%` }} />
          </div>
          <div className="mt-3 grid grid-cols-2 gap-3">
            <SheetMetric
              label={t('contacts.import.result.importedLabel')}
              value={sheet.importedCount}
              tone="teal"
            />
            <SheetMetric
              label={t('contacts.import.result.failedLabel')}
              value={sheet.failedCount}
              tone={sheet.failedCount > 0 ? 'rose' : 'slate'}
            />
          </div>
        </div>
      </div>

      <div className="space-y-3 px-4 py-4">
        {!sheet.isSuccess && (
          <Notice tone="error">
            {sheet.errorMessage || t('contacts.import.result.sheetFailed')}
          </Notice>
        )}

        {sheet.rowErrors.length > 0 ? (
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-semibold tracking-wide text-slate-500">
                {t('contacts.import.result.rowErrorsTitle')}
              </p>
              <span className="text-xs text-slate-500">
                {t('contacts.import.result.countItems', { count: sheet.rowErrors.length })}
              </span>
            </div>
            <div className="overflow-x-auto rounded-xl border border-slate-200">
              <table className="w-full min-w-[420px] text-start text-sm">
                <thead className="bg-slate-50/80 text-xs font-semibold text-slate-600">
                  <tr>
                    <th scope="col" className="px-3.5 py-2.5 text-start">
                      {t('contacts.import.result.columns.row')}
                    </th>
                    <th scope="col" className="px-3.5 py-2.5 text-start">
                      {t('contacts.import.result.columns.identifier')}
                    </th>
                    <th scope="col" className="px-3.5 py-2.5 text-start">
                      {t('contacts.import.result.columns.issue')}
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {sheet.rowErrors.slice(0, VISIBLE_ROW_ERRORS).map((error, index) => (
                    <tr key={`${error.rowNumber}-${index}`} className="align-top">
                      <td className="px-3.5 py-2.5 tabular-nums text-slate-500">
                        {error.rowNumber}
                      </td>
                      <td
                        className="max-w-[180px] px-3.5 py-2.5 text-slate-700 break-words"
                        dir="auto"
                      >
                        {error.identifier || '—'}
                      </td>
                      <td className="px-3.5 py-2.5 text-rose-700 break-words" dir="auto">
                        {error.message || t('contacts.import.result.unknownError')}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {hidden > 0 && (
              <p className="text-xs text-slate-500">
                {t('contacts.import.result.moreErrors', { count: hidden })}
              </p>
            )}
          </div>
        ) : sheet.isSuccess && sheet.failedCount === 0 ? (
          <p className="text-sm text-slate-500">{t('contacts.import.result.noRowErrors')}</p>
        ) : null}
      </div>
    </li>
  )
}

function SheetMetric({
  label,
  value,
  tone,
}: {
  label: string
  value: number
  tone: 'teal' | 'rose' | 'slate'
}) {
  const valueClass = {
    teal: 'text-teal-700',
    rose: 'text-rose-700',
    slate: 'text-slate-700',
  }[tone]
  return (
    <div className="rounded-lg bg-slate-50 px-3 py-2.5 ring-1 ring-inset ring-slate-100">
      <p className="text-[11px] text-slate-500">{label}</p>
      <p className={cn('mt-1 text-lg font-semibold tabular-nums', valueClass)} dir="ltr">
        {value}
      </p>
    </div>
  )
}

function StatCard({
  label,
  value,
  note,
  tone,
}: {
  label: string
  value: number
  note: string
  tone: 'teal' | 'rose' | 'sky' | 'amber' | 'slate'
}) {
  const styles = {
    teal: { card: 'border-teal-100 bg-teal-50/40', value: 'text-teal-700', bar: 'bg-teal-500' },
    rose: { card: 'border-rose-100 bg-rose-50/40', value: 'text-rose-700', bar: 'bg-rose-400' },
    sky: { card: 'border-sky-100 bg-sky-50/40', value: 'text-sky-700', bar: 'bg-sky-500' },
    amber: {
      card: 'border-amber-100 bg-amber-50/40',
      value: 'text-amber-700',
      bar: 'bg-amber-400',
    },
    slate: {
      card: 'border-slate-200 bg-slate-50/60',
      value: 'text-slate-700',
      bar: 'bg-slate-400',
    },
  }[tone]

  return (
    <div className={cn('relative overflow-hidden rounded-xl border p-4', styles.card)}>
      <div className={cn('absolute inset-x-0 top-0 h-1', styles.bar)} />
      <p className="text-xs font-medium text-slate-600">{label}</p>
      <p
        className={cn('mt-3 text-3xl font-bold tabular-nums tracking-tight', styles.value)}
        dir="ltr"
      >
        {value}
      </p>
      <p className="mt-2 text-[11px] leading-5 text-slate-500">{note}</p>
    </div>
  )
}

function DistributionRow({
  color,
  label,
  value,
  percent,
}: {
  color: string
  label: string
  value: number
  percent: number
}) {
  return (
    <div className="flex items-center gap-3 rounded-lg bg-white px-3 py-2.5 ring-1 ring-slate-200/80">
      <span className={cn('size-2.5 shrink-0 rounded-full', color)} aria-hidden="true" />
      <div className="min-w-0 flex-1">
        <p className="text-xs text-slate-500">{label}</p>
        <p className="mt-0.5 text-sm font-semibold text-slate-800 tabular-nums" dir="ltr">
          {value}
          <span className="ms-1.5 text-xs font-normal text-slate-400">({percent.toFixed(1)}%)</span>
        </p>
      </div>
    </div>
  )
}

function MetaPill({ icon, label, value }: { icon: ReactNode; label: string; value: string }) {
  return (
    <span className="inline-flex max-w-full items-center gap-2 rounded-full bg-white/10 px-3 py-1.5 text-teal-50 ring-1 ring-white/15 backdrop-blur-sm">
      <span className="shrink-0 text-teal-100/90">{icon}</span>
      <span className="truncate">
        <span className="text-teal-100/75">{label}: </span>
        <span className="font-medium text-white" dir="auto">
          {value}
        </span>
      </span>
    </span>
  )
}

function SummaryRow({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="flex min-w-0 items-start justify-between gap-3 border-b border-dashed border-slate-200 pb-3 last:border-0 last:pb-0">
      <dt className="shrink-0 text-slate-500">{label}</dt>
      <dd className="min-w-0 text-end font-medium text-slate-800" dir="auto">
        {value}
      </dd>
    </div>
  )
}
