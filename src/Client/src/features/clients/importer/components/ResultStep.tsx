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
} from 'lucide-react'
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
    (sheet) =>
      !sheet.isSuccess ||
      sheet.failedCount > 0 ||
      sheet.importedWithWarningsCount > 0 ||
      sheet.warnings.length > 0,
  ).length
  const hasProblems =
    result.failedCount > 0 ||
    result.importedWithWarningsCount > 0 ||
    result.campaignErrors.length > 0 ||
    result.sheets.some(
      (sheet) =>
        !sheet.isSuccess ||
        sheet.failedCount > 0 ||
        sheet.importedWithWarningsCount > 0 ||
        sheet.warnings.length > 0,
    )
  const hasImports = result.importedCount > 0

  const totalRows = result.totalRows
  const importedPct = totalRows > 0 ? (result.importedCount / totalRows) * 100 : 0
  const duplicatePct = totalRows > 0 ? (result.duplicateCount / totalRows) * 100 : 0
  const failedPct = totalRows > 0 ? (result.failedCount / totalRows) * 100 : 0

  const title = hasImports
    ? t('contacts.import.result.title', { count: result.importedCount })
    : hasProblems
      ? t('contacts.import.result.titleNoImports')
      : t('contacts.import.result.titleEmpty')

  return (
    <div className="mx-auto max-w-6xl space-y-6" aria-live="polite">
      {/* Executive overview */}
      <section className="ui-panel-enter overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
        <div className="grid gap-6 p-5 sm:p-6 lg:grid-cols-[minmax(0,1fr)_220px] lg:items-center lg:p-7">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-teal-50 px-3 py-1 text-xs font-semibold text-teal-800 ring-1 ring-inset ring-teal-200 dark:bg-teal-950/50 dark:text-teal-300 dark:ring-teal-800">
                {hasProblems ? (
                  <CircleAlert aria-hidden="true" className="size-3.5" />
                ) : (
                  <CheckCircle2 aria-hidden="true" className="size-3.5" />
                )}
                {hasProblems
                  ? t('contacts.import.result.statusProblems')
                  : t('contacts.import.result.statusSuccess')}
              </span>
              <span className="text-xs text-muted-foreground">
                {t('contacts.import.result.kicker')}
              </span>
            </div>
            <h2 className="mt-3 text-2xl font-bold tracking-tight text-card-foreground sm:text-3xl">
              {title}
            </h2>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground">
              {hasProblems
                ? t('contacts.import.result.subtitleProblems')
                : t('contacts.import.result.subtitleSuccess')}
            </p>

            <div className="mt-5 flex flex-wrap gap-2">
              <MetaPill
                icon={<Layers aria-hidden="true" className="size-3.5" />}
                label={t('contacts.import.result.campaign')}
                value={campaignName}
              />
              <MetaPill
                icon={<FileSpreadsheet aria-hidden="true" className="size-3.5" />}
                label={t('contacts.import.result.sheetsLabel')}
                value={String(result.sheetsProcessed)}
              />
            </div>

            <div className="mt-6 flex flex-wrap items-center gap-2">
              <Button type="button" onClick={onAnother}>
                <RefreshCw aria-hidden="true" />
                {t('contacts.import.result.another')}
              </Button>
              <Link
                to={clientsUrl}
                className="inline-flex h-9 items-center justify-center gap-2 rounded-lg border border-border bg-background px-4 text-sm font-medium text-foreground transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
              >
                <FileSpreadsheet aria-hidden="true" className="size-4" />
                {campaignId ? t('contacts.import.result.filter') : t('contacts.import.result.view')}
              </Link>
            </div>
          </div>

          <div className="flex items-center gap-4 rounded-2xl bg-muted/60 p-4 lg:flex-col lg:justify-center lg:gap-3 lg:bg-transparent lg:p-0">
            <div
              className="grid size-28 shrink-0 place-items-center rounded-full p-[9px]"
              style={{
                background: `conic-gradient(#0d9488 ${importedPct}%, var(--border) ${importedPct}% 100%)`,
              }}
              role="img"
              aria-label={`${importedPct.toFixed(1)}%`}
            >
              <div className="grid size-full place-items-center rounded-full bg-card text-center">
                <div>
                  <p className="text-2xl font-bold tabular-nums text-card-foreground" dir="ltr">
                    {importedPct.toFixed(1)}%
                  </p>
                  <p className="text-[10px] font-medium text-muted-foreground">
                    {t('contacts.import.result.importedLabel')}
                  </p>
                </div>
              </div>
            </div>
            <div className="min-w-0 lg:text-center">
              <p className="text-sm font-semibold text-card-foreground">
                {hasProblems
                  ? t('contacts.import.result.statusProblems')
                  : t('contacts.import.result.statusSuccess')}
              </p>
              <p className="mt-1 text-xs leading-5 text-muted-foreground">
                {t('contacts.import.result.totalRows', { count: totalRows })}
              </p>
            </div>
          </div>
        </div>

        {/* Management KPIs */}
        <div className="grid grid-cols-2 gap-px border-t border-border bg-border sm:grid-cols-3 xl:grid-cols-7">
          <StatCard
            label={t('contacts.import.result.importedLabel')}
            value={result.importedCount}
            note={t('contacts.import.result.importedNote')}
            tone="teal"
          />
          <StatCard
            label={t('contacts.import.result.warningsLabel')}
            value={result.importedWithWarningsCount}
            note={t('contacts.import.result.warningsNote')}
            tone={result.importedWithWarningsCount > 0 ? 'amber' : 'slate'}
          />
          <StatCard
            label={t('contacts.import.result.duplicatesLabel')}
            value={result.duplicateCount}
            note={t('contacts.import.result.duplicatesNote')}
            tone="slate"
          />
          <StatCard
            label={t('contacts.import.result.failedLabel')}
            value={result.failedCount}
            note={t('contacts.import.result.failedNote')}
            tone={result.failedCount > 0 ? 'rose' : 'slate'}
          />
          <StatCard
            label={t('contacts.import.result.successRate')}
            value={`${importedPct.toFixed(1)}%`}
            note={t('contacts.import.result.distributionHint')}
            tone="sky"
          />
          <StatCard
            label={t('contacts.import.result.sheetsLabel')}
            value={result.sheetsProcessed}
            note={t('contacts.import.result.sheetsNote')}
            tone="slate"
          />
          <StatCard
            label={t('contacts.import.result.issuesLabel')}
            value={sheetIssues + result.campaignErrors.length}
            note={t('contacts.import.result.issuesNote')}
            tone={hasProblems ? 'amber' : 'slate'}
          />
        </div>
      </section>

      {/* Import quality and campaign summary */}
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1.45fr)_minmax(280px,0.85fr)]">
        <section className="ui-panel-enter rounded-2xl border border-border bg-card p-5 shadow-sm sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h3 className="text-base font-semibold text-card-foreground">
                {t('contacts.import.result.distributionTitle')}
              </h3>
              <p className="mt-1 text-xs leading-5 text-muted-foreground">
                {t('contacts.import.result.distributionHint')}
              </p>
            </div>
            <span className="rounded-full bg-muted px-3 py-1 text-xs font-medium text-muted-foreground">
              {t('contacts.import.result.totalRows', { count: totalRows })}
            </span>
          </div>
          <div className="mt-6">
            <div
              className="flex h-3 overflow-hidden rounded-full bg-muted"
              role="img"
              aria-label={t('contacts.import.result.distributionAria', {
                imported: result.importedCount,
                failed: result.failedCount,
              })}
            >
              <div
                className="h-full bg-teal-600 transition-[width] duration-700 ease-out"
                style={{ width: `${importedPct}%` }}
              />
              <div
                className="h-full bg-amber-400 transition-[width] duration-700 ease-out"
                style={{ width: `${duplicatePct}%` }}
              />
              <div
                className="h-full bg-rose-500 transition-[width] duration-700 ease-out"
                style={{ width: `${failedPct}%` }}
              />
            </div>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <DistributionRow
                color="bg-teal-600"
                label={t('contacts.import.result.importedLabel')}
                value={result.importedCount}
                percent={importedPct}
              />
              <DistributionRow
                color="bg-amber-400"
                label={t('contacts.import.result.duplicatesLabel')}
                value={result.duplicateCount}
                percent={duplicatePct}
              />
              <DistributionRow
                color="bg-rose-500"
                label={t('contacts.import.result.failedLabel')}
                value={result.failedCount}
                percent={failedPct}
              />
            </div>
          </div>
        </section>

        <section className="ui-panel-enter rounded-2xl border border-border bg-card p-5 shadow-sm sm:p-6">
          <h3 className="text-base font-semibold text-card-foreground">
            {t('contacts.import.result.campaign')}
          </h3>
          <p className="mt-2 break-words text-sm font-semibold text-foreground" dir="auto">
            {campaignName}
          </p>
          <dl className="mt-5 space-y-3 text-sm">
            <SummaryRow
              label={t('contacts.import.result.sheetsProcessed')}
              value={<span className="tabular-nums">{result.sheetsProcessed}</span>}
            />
            <SummaryRow
              label={t('contacts.import.result.importedLabel')}
              value={<span className="tabular-nums text-teal-700 dark:text-teal-300">{result.importedCount}</span>}
            />
            <SummaryRow
              label={t('contacts.import.result.failedLabel')}
              value={
                <span
                  className={cn(
                    'tabular-nums',
                    result.failedCount > 0 ? 'text-rose-600 dark:text-rose-300' : 'text-foreground',
                  )}
                >
                  {result.failedCount}
                </span>
              }
            />
            <SummaryRow
              label={t('contacts.import.result.issuesLabel')}
              value={<span className="tabular-nums">{sheetIssues + result.campaignErrors.length}</span>}
            />
          </dl>
        </section>
      </div>

      {hasRowErrors && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-200 bg-amber-50/70 px-4 py-3 dark:border-amber-900/70 dark:bg-amber-950/25">
          <div className="flex min-w-0 items-start gap-3">
            <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-amber-100 text-amber-800 dark:bg-amber-900/50 dark:text-amber-300">
              <AlertTriangle aria-hidden="true" className="size-4" />
            </span>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-amber-950 dark:text-amber-200">
                {t('contacts.import.result.failedRowsTitle')}
              </p>
              <p className="mt-0.5 text-xs leading-5 text-amber-900/75 dark:text-amber-200/70">
                {t('contacts.import.result.failedRowsHint')}
              </p>
            </div>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="border-amber-300 bg-card text-amber-950 hover:bg-amber-100 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200 dark:hover:bg-amber-900/60"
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
            <h3 className="text-sm font-semibold text-foreground">
              {t('contacts.import.result.campaignErrorsTitle')}
            </h3>
            <span className="text-xs text-muted-foreground">
              {t('contacts.import.result.countItems', { count: result.campaignErrors.length })}
            </span>
          </div>
          <div className="grid gap-3 md:grid-cols-2">
            {result.campaignErrors.map((error, index) => (
              <div
                key={error.campaignId || `campaign-error-${index}`}
                className="rounded-xl border border-rose-200 bg-rose-50/60 p-4 dark:border-rose-900/70 dark:bg-rose-950/25"
              >
                <div className="flex items-start gap-3">
                  <span className="mt-0.5 grid size-8 shrink-0 place-items-center rounded-lg bg-card text-rose-600 ring-1 ring-rose-200 dark:ring-rose-900">
                    <AlertTriangle aria-hidden="true" className="size-4" />
                  </span>
                  <div className="min-w-0">
                    <p className="font-medium text-foreground" dir="auto">
                      {error.campaignTitle || t('contacts.import.result.unknownCampaign')}
                    </p>
                    <p className="mt-1 text-sm text-rose-700 dark:text-rose-300" dir="auto">
                      {error.message || t('contacts.import.result.unknownError')}
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Sheets */}
      {result.sheets.length > 0 && (
        <section className="space-y-3">
          <div className="flex flex-wrap items-end justify-between gap-2 px-1">
            <div>
              <h3 className="text-sm font-semibold text-card-foreground">
                {t('contacts.import.result.sheetsDetailsTitle')}
              </h3>
              <p className="mt-1 text-xs text-muted-foreground">
                {t('contacts.import.result.sheetsDetailsHint')}
              </p>
            </div>
            <span className="rounded-full bg-card px-2.5 py-1 text-xs font-medium text-muted-foreground ring-1 ring-border">
              {t('contacts.import.result.sheetsCount', { count: result.sheets.length })}
            </span>
          </div>

          <ul className="grid gap-4 xl:grid-cols-2">
            {result.sheets.map((sheet) => (
              <SheetResult key={sheet.sheetId} sheet={sheet} campaignId={campaignId} campaignName={campaignName} />
            ))}
          </ul>
        </section>
      )}
    </div>
  )
}

const VISIBLE_ROW_ERRORS = 5

function SheetResult({
  sheet,
  campaignId,
  campaignName,
}: {
  sheet: SheetImportSummary
  campaignId?: string
  campaignName: string
}) {
  const { t } = useTranslation()
  const hidden = sheet.rowErrors.length - VISIBLE_ROW_ERRORS
  const total = sheet.totalRows
  const importedPct = total > 0 ? (sheet.importedCount / total) * 100 : 0
  const duplicatePct = total > 0 ? (sheet.duplicateCount / total) * 100 : 0
  const failedPct = total > 0 ? (sheet.failedCount / total) * 100 : 0
  const hasIssues =
    !sheet.isSuccess ||
    sheet.failedCount > 0 ||
    sheet.importedWithWarningsCount > 0 ||
    sheet.warnings.length > 0

  return (
    <li className="overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
      <div className="border-b border-border px-4 py-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-muted text-muted-foreground">
                <FileSpreadsheet aria-hidden="true" className="size-4" />
              </span>
              <div className="min-w-0">
                <p className="truncate font-semibold text-card-foreground" dir="auto">
                  {sheet.sheetName || t('contacts.import.result.unnamedSheet')}
                </p>
                <p className="text-xs text-muted-foreground">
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
                ? 'bg-amber-50 text-amber-800 ring-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:ring-amber-900'
                : 'bg-teal-50 text-teal-800 ring-teal-200 dark:bg-teal-950/40 dark:text-teal-300 dark:ring-teal-900',
            )}
          >
            {hasIssues
              ? t('contacts.import.result.statusProblems')
              : t('contacts.import.result.statusSuccess')}
          </span>
        </div>

        <div className="mt-4">
          <div
            className="flex h-2.5 overflow-hidden rounded-full bg-muted"
            role="img"
            aria-label={t('contacts.import.result.sheetDistributionAria', {
              sheet: sheet.sheetName || t('contacts.import.result.unnamedSheet'),
              imported: sheet.importedCount,
              failed: sheet.failedCount,
            })}
          >
            <div className="h-full bg-teal-500" style={{ width: `${importedPct}%` }} />
            <div className="h-full bg-amber-400" style={{ width: `${duplicatePct}%` }} />
            <div className="h-full bg-rose-400" style={{ width: `${failedPct}%` }} />
          </div>
          <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
            <SheetMetric label={t('contacts.import.result.importedLabel')} value={sheet.importedCount} tone="teal" />
            <SheetMetric label={t('contacts.import.result.warningsLabel')} value={sheet.importedWithWarningsCount} tone="slate" />
            <SheetMetric label={t('contacts.import.result.duplicatesLabel')} value={sheet.duplicateCount} tone="slate" />
            <SheetMetric label={t('contacts.import.result.failedLabel')} value={sheet.failedCount} tone={sheet.failedCount > 0 ? 'rose' : 'slate'} />
          </div>
        </div>
      </div>

      <div className="space-y-3 px-4 py-4">
        {!sheet.isSuccess && (
          <Notice tone="error">
            {sheet.errorMessage || t('contacts.import.result.sheetFailed')}
          </Notice>
        )}

        {sheet.warnings.length > 0 && (
          <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-3 dark:border-amber-900/60 dark:bg-amber-950/20">
            <p className="mb-2 text-xs font-semibold text-amber-900 dark:text-amber-200">
              {t('contacts.import.result.warningsLabel')} ({sheet.warnings.length})
            </p>
            <ul className="max-h-64 space-y-1.5 overflow-y-auto text-xs leading-5 text-amber-900/80 dark:text-amber-200/80">
              {sheet.warnings.map((warning, index) => (
                <li key={`${warning.studentId}-${index}`} dir="auto">
                  {warning.studentId ? (
                    <Link
                      to={paths.studentProfile(warning.studentId)}
                      state={{
                        from: campaignId ? paths.campaign(campaignId) : paths.clientsImport,
                        fromLabel: campaignName,
                      }}
                      title={t('contacts.import.result.openStudentProfile')}
                      className="inline-flex max-w-full items-start gap-1 rounded-sm underline-offset-4 transition-colors hover:text-amber-950 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-600/60 dark:hover:text-amber-100"
                    >
                      <span>{warning.message}</span>
                      <span className="shrink-0 text-[10px] opacity-70" aria-hidden="true">↗</span>
                    </Link>
                  ) : (
                    <span>{warning.message}</span>
                  )}
                </li>
              ))}
            </ul>
          </div>
        )}

        {sheet.rowErrors.length > 0 ? (
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-semibold tracking-wide text-muted-foreground">
                {t('contacts.import.result.rowErrorsTitle')}
              </p>
              <span className="text-xs text-muted-foreground">
                {t('contacts.import.result.countItems', { count: sheet.rowErrors.length })}
              </span>
            </div>
            <div className="overflow-x-auto rounded-xl border border-border">
              <table className="w-full min-w-[420px] text-start text-sm">
                <thead className="bg-muted/70 text-xs font-semibold text-muted-foreground">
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
                <tbody className="divide-y divide-border">
                  {sheet.rowErrors.slice(0, VISIBLE_ROW_ERRORS).map((error, index) => (
                    <tr key={`${error.rowNumber}-${index}`} className="align-top">
                      <td className="px-3.5 py-2.5 tabular-nums text-muted-foreground">
                        {error.rowNumber}
                      </td>
                      <td
                        className="max-w-[180px] px-3.5 py-2.5 text-foreground break-words"
                        dir="auto"
                      >
                        {error.identifier || '—'}
                      </td>
                      <td
        className="px-3.5 py-2.5 break-words text-rose-700 dark:text-rose-300"
        dir="auto"
      >
                        {error.message || t('contacts.import.result.unknownError')}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {hidden > 0 && (
              <p className="text-xs text-muted-foreground">
                {t('contacts.import.result.moreErrors', { count: hidden })}
              </p>
            )}
          </div>
        ) : sheet.isSuccess && sheet.failedCount === 0 ? (
          <p className="text-sm text-muted-foreground">{t('contacts.import.result.noRowErrors')}</p>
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
    slate: 'text-foreground',
  }[tone]
  return (
    <div className="rounded-lg bg-muted px-3 py-2.5 ring-1 ring-inset ring-border">
      <p className="text-[11px] text-muted-foreground">{label}</p>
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
  value: number | string
  note: string
  tone: 'teal' | 'rose' | 'sky' | 'amber' | 'slate'
}) {
  const styles = {
    teal: { card: 'bg-card', value: 'text-teal-700 dark:text-teal-300', bar: 'bg-teal-500' },
    rose: { card: 'bg-card', value: 'text-rose-700 dark:text-rose-300', bar: 'bg-rose-500' },
    sky: { card: 'bg-card', value: 'text-sky-700 dark:text-sky-300', bar: 'bg-sky-500' },
    amber: { card: 'bg-card', value: 'text-amber-700 dark:text-amber-300', bar: 'bg-amber-500' },
    slate: { card: 'bg-card', value: 'text-foreground', bar: 'bg-slate-400' },
  }[tone]

  return (
    <div className={cn('relative min-w-0 overflow-hidden p-4', styles.card)}>
      <div className={cn('absolute inset-x-0 top-0 h-1', styles.bar)} />
      <p className="text-xs font-medium text-muted-foreground">{label}</p>
      <p
        className={cn(
          'mt-2 text-2xl font-bold tabular-nums tracking-tight sm:text-[1.7rem]',
          styles.value,
        )}
        dir="ltr"
      >
        {value}
      </p>
      <p className="mt-1 text-[11px] leading-5 text-muted-foreground">{note}</p>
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
    <div className="flex items-center gap-3 rounded-lg bg-card px-3 py-2.5 ring-1 ring-border">
      <span className={cn('size-2.5 shrink-0 rounded-full', color)} aria-hidden="true" />
      <div className="min-w-0 flex-1">
        <p className="text-xs text-muted-foreground">{label}</p>
        <p className="mt-0.5 text-sm font-semibold text-card-foreground tabular-nums" dir="ltr">
          {value}
          <span className="ms-1.5 text-xs font-normal text-muted-foreground">
            ({percent.toFixed(1)}%)
          </span>
        </p>
      </div>
    </div>
  )
}

function MetaPill({ icon, label, value }: { icon: ReactNode; label: string; value: string }) {
  return (
    <span className="inline-flex max-w-full items-center gap-2 rounded-full bg-muted px-3 py-1.5 text-muted-foreground ring-1 ring-border">
      <span className="shrink-0 text-muted-foreground">{icon}</span>
      <span className="truncate">
        <span className="text-muted-foreground">{label}: </span>
        <span className="font-medium text-foreground" dir="auto">
          {value}
        </span>
      </span>
    </span>
  )
}

function SummaryRow({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="flex min-w-0 items-start justify-between gap-3 border-b border-dashed border-border pb-3 last:border-0 last:pb-0">
      <dt className="shrink-0 text-muted-foreground">{label}</dt>
      <dd className="min-w-0 text-end font-medium text-card-foreground" dir="auto">
        {value}
      </dd>
    </div>
  )
}
