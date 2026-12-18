import { useMemo, useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import {
  AlertTriangle,
  BarChart3,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  CircleAlert,
  Copy,
  Download,
  FileSpreadsheet,
  Layers,
  Lightbulb,
  RefreshCw,
  Rows3,
  UserCheck,
  UserRound,
  XCircle,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { paths } from '@/app/router/paths'
import { VirtualList } from '@/components/common/VirtualList'
import { cn } from '@/lib/utils'
import { downloadErrorRows } from '../constants'
import { RESULTS_VIEW_PARAM, RESULTS_VIEW_VALUE } from '../lib/resultStorage'
import type { ImportResult, SheetImportSummary } from '../types'
import { Notice } from './StepParts'

interface ResultStepProps {
  result: ImportResult
  campaignId?: string
  campaignName: string
  onAnother: () => void
}

type Tone = 'teal' | 'emerald' | 'amber' | 'slate' | 'rose' | 'zinc'

// Segment colors shared by the donut, bars and legends.
const SEGMENT_COLORS: Record<Tone, { hex: string; dot: string; text: string; soft: string }> = {
  emerald: {
    hex: '#0d9488',
    dot: 'bg-teal-600',
    text: 'text-teal-700 dark:text-teal-300',
    soft: 'bg-teal-50 dark:bg-teal-950/40',
  },
  teal: {
    hex: '#0d9488',
    dot: 'bg-teal-600',
    text: 'text-teal-700 dark:text-teal-300',
    soft: 'bg-teal-50 dark:bg-teal-950/40',
  },
  amber: {
    hex: '#f59e0b',
    dot: 'bg-amber-500',
    text: 'text-amber-700 dark:text-amber-300',
    soft: 'bg-amber-50 dark:bg-amber-950/40',
  },
  slate: {
    hex: '#64748b',
    dot: 'bg-slate-500',
    text: 'text-slate-700 dark:text-slate-300',
    soft: 'bg-slate-100 dark:bg-slate-800/60',
  },
  rose: {
    hex: '#e11d48',
    dot: 'bg-rose-600',
    text: 'text-rose-700 dark:text-rose-300',
    soft: 'bg-rose-50 dark:bg-rose-950/40',
  },
  zinc: {
    hex: '#cbd5e1',
    dot: 'bg-slate-300',
    text: 'text-muted-foreground',
    soft: 'bg-muted',
  },
}

interface Segment {
  key: string
  label: string
  value: number
  tone: Tone
}

const pct = (value: number, total: number) => (total > 0 ? (value / total) * 100 : 0)
const fmtPct = (value: number) => `${value % 1 === 0 ? value.toFixed(0) : value.toFixed(1)}%`

function sheetHasIssues(sheet: SheetImportSummary) {
  return (
    !sheet.isSuccess ||
    sheet.failedCount > 0 ||
    sheet.importedWithWarningsCount > 0 ||
    sheet.warnings.length > 0 ||
    sheet.rowErrors.length > 0
  )
}

function analyze(result: ImportResult) {
  const imported = result.importedCount
  const warnings = Math.min(result.importedWithWarningsCount, imported)
  const clean = Math.max(imported - warnings, 0)
  const duplicates = result.duplicateCount
  const failed = result.failedCount
  const counted = imported + duplicates + failed
  const total = Math.max(result.totalRows, counted)
  const other = Math.max(total - counted, 0)

  // Group rejected rows by message to surface the main causes.
  const reasonMap = new Map<string, number>()
  for (const sheet of result.sheets) {
    for (const error of sheet.rowErrors) {
      const key = error.message || ''
      reasonMap.set(key, (reasonMap.get(key) ?? 0) + 1)
    }
  }
  const reasons = [...reasonMap.entries()]
    .map(([message, count]) => ({ message, count }))
    .sort((a, b) => b.count - a.count)

  const worstSheet = [...result.sheets]
    .filter((sheet) => sheet.failedCount > 0)
    .sort((a, b) => b.failedCount - a.failedCount)[0]
  const brokenSheets = result.sheets.filter((sheet) => !sheet.isSuccess).length
  const issueSheets = result.sheets.filter(sheetHasIssues)
  const totalWarnings = result.sheets.reduce((sum, sheet) => sum + sheet.warnings.length, 0)
  const totalRowErrors = result.sheets.reduce((sum, sheet) => sum + sheet.rowErrors.length, 0)

  const importRate = pct(imported, total)
  const failedRate = pct(failed, total)
  const health: 'excellent' | 'good' | 'attention' =
    failed === 0 && warnings === 0 && brokenSheets === 0 && result.campaignErrors.length === 0
      ? 'excellent'
      : failedRate < 10 && brokenSheets === 0 && result.campaignErrors.length === 0
        ? 'good'
        : 'attention'

  return {
    total,
    imported,
    clean,
    warnings,
    duplicates,
    failed,
    other,
    importRate,
    qualityRate: pct(clean, imported),
    reasons,
    worstSheet,
    brokenSheets,
    issueSheets,
    totalWarnings,
    totalRowErrors,
    health,
  }
}

export function ResultStep({ result, campaignId, campaignName, onAnother }: ResultStepProps) {
  const { t } = useTranslation()
  const stats = useMemo(() => analyze(result), [result])
  const clientsUrl = campaignId
    ? `${paths.clients}?campaignId=${encodeURIComponent(campaignId)}`
    : paths.clients
  const hasProblems = stats.health !== 'excellent'
  const hasReviewItems =
    stats.totalWarnings > 0 || stats.totalRowErrors > 0 || stats.brokenSheets > 0

  const segments: Segment[] = [
    {
      key: 'clean',
      label: t('contacts.import.result.cleanLabel'),
      value: stats.clean,
      tone: 'emerald',
    },
    {
      key: 'warnings',
      label: t('contacts.import.result.warningsLabel'),
      value: stats.warnings,
      tone: 'amber',
    },
    {
      key: 'duplicates',
      label: t('contacts.import.result.duplicatesLabel'),
      value: stats.duplicates,
      tone: 'slate',
    },
    {
      key: 'failed',
      label: t('contacts.import.result.failedLabel'),
      value: stats.failed,
      tone: 'rose',
    },
    ...(stats.other > 0
      ? [
          {
            key: 'other',
            label: t('contacts.import.result.otherLabel'),
            value: stats.other,
            tone: 'zinc' as Tone,
          },
        ]
      : []),
  ]

  const title =
    stats.imported > 0
      ? t('contacts.import.result.title', { count: stats.imported })
      : hasProblems
        ? t('contacts.import.result.titleNoImports')
        : t('contacts.import.result.titleEmpty')

  const healthStyle = {
    excellent:
      'bg-teal-50 text-teal-800 ring-teal-200 dark:bg-teal-950/50 dark:text-teal-300 dark:ring-teal-800',
    good: 'bg-sky-50 text-sky-800 ring-sky-200 dark:bg-sky-950/50 dark:text-sky-300 dark:ring-sky-800',
    attention:
      'bg-amber-50 text-amber-800 ring-amber-200 dark:bg-amber-950/50 dark:text-amber-300 dark:ring-amber-800',
  }[stats.health]

  return (
    <div className="mx-auto max-w-6xl space-y-6" aria-live="polite">
      {/* Overview */}
      <section className="ui-panel-enter overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
        <div className="grid gap-6 p-5 sm:p-6 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-center lg:p-7">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={cn(
                  'inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ring-1 ring-inset',
                  healthStyle,
                )}
              >
                {hasProblems ? (
                  <CircleAlert aria-hidden="true" className="size-3.5" />
                ) : (
                  <CheckCircle2 aria-hidden="true" className="size-3.5" />
                )}
                {t(`contacts.import.result.health.${stats.health}`)}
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
              <MetaPill
                icon={<Rows3 aria-hidden="true" className="size-3.5" />}
                label={t('contacts.import.result.totalRowsLabel')}
                value={String(stats.total)}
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
                <UserRound aria-hidden="true" className="size-4" />
                {campaignId ? t('contacts.import.result.filter') : t('contacts.import.result.view')}
              </Link>
              {stats.totalRowErrors > 0 && (
                <Button
                  type="button"
                  variant="outline"
                  onClick={() =>
                    downloadErrorRows(result.sheets, [
                      t('contacts.import.result.columns.sheet'),
                      t('contacts.import.result.columns.row'),
                      t('contacts.import.result.columns.identifier'),
                      t('contacts.import.result.columns.issue'),
                    ])
                  }
                >
                  <Download aria-hidden="true" />
                  {t('contacts.import.result.downloadErrors')}
                </Button>
              )}
            </div>
          </div>

          <Donut segments={segments} total={stats.total} rate={stats.importRate} />
        </div>

        {/* KPIs */}
        <div className="grid grid-cols-2 gap-px border-t border-border bg-border md:grid-cols-3 xl:grid-cols-5">
          <KpiCard
            icon={<Rows3 aria-hidden="true" className="size-4" />}
            label={t('contacts.import.result.totalRowsLabel')}
            value={stats.total}
            note={t('contacts.import.result.totalRowsNote')}
            tone="zinc"
          />
          <KpiCard
            icon={<UserCheck aria-hidden="true" className="size-4" />}
            label={t('contacts.import.result.importedLabel')}
            value={stats.imported}
            percent={stats.importRate}
            note={t('contacts.import.result.ofTotal')}
            tone="teal"
          />
          <KpiCard
            icon={<AlertTriangle aria-hidden="true" className="size-4" />}
            label={t('contacts.import.result.warningsLabel')}
            value={stats.warnings}
            percent={pct(stats.warnings, stats.total)}
            note={t('contacts.import.result.ofTotal')}
            tone="amber"
          />
          <KpiCard
            icon={<Copy aria-hidden="true" className="size-4" />}
            label={t('contacts.import.result.duplicatesLabel')}
            value={stats.duplicates}
            percent={pct(stats.duplicates, stats.total)}
            note={t('contacts.import.result.ofTotal')}
            tone="slate"
          />
          <KpiCard
            icon={<XCircle aria-hidden="true" className="size-4" />}
            label={t('contacts.import.result.failedLabel')}
            value={stats.failed}
            percent={pct(stats.failed, stats.total)}
            note={t('contacts.import.result.ofTotal')}
            tone="rose"
          />
        </div>
      </section>

      {/* Distribution and insights */}
      <div className="grid gap-4 lg:grid-cols-2">
        <Panel
          icon={<BarChart3 aria-hidden="true" className="size-4" />}
          title={t('contacts.import.result.distributionTitle')}
          hint={t('contacts.import.result.distributionHint')}
        >
          <StackedBar segments={segments} total={stats.total} />
          <ul className="mt-5 space-y-2.5">
            {segments.map((segment) => (
              <BreakdownRow key={segment.key} segment={segment} total={stats.total} />
            ))}
          </ul>
          <div className="mt-5 grid grid-cols-2 gap-3">
            <RateTile
              label={t('contacts.import.result.successRate')}
              hint={t('contacts.import.result.successRateHint')}
              value={stats.importRate}
              tone="teal"
            />
            <RateTile
              label={t('contacts.import.result.qualityRate')}
              hint={t('contacts.import.result.qualityRateHint')}
              value={stats.qualityRate}
              tone={stats.qualityRate >= 90 ? 'teal' : 'amber'}
            />
          </div>
        </Panel>

        <div className="grid gap-4">
          <Panel
            icon={<Lightbulb aria-hidden="true" className="size-4" />}
            title={t('contacts.import.result.insightsTitle')}
            hint={t('contacts.import.result.insightsHint')}
          >
            <ul className="space-y-2.5">
              <Insight tone="teal">
                {t('contacts.import.result.insight.importRate', {
                  pct: fmtPct(stats.importRate),
                  count: stats.imported,
                  total: stats.total,
                })}
              </Insight>
              {stats.imported > 0 && (
                <Insight tone={stats.warnings > 0 ? 'amber' : 'teal'}>
                  {t('contacts.import.result.insight.quality', {
                    pct: fmtPct(stats.qualityRate),
                    count: stats.warnings,
                  })}
                </Insight>
              )}
              {stats.duplicates > 0 && (
                <Insight tone="slate">
                  {t('contacts.import.result.insight.duplicates', { count: stats.duplicates })}
                </Insight>
              )}
              <Insight tone={stats.failed > 0 ? 'rose' : 'teal'}>
                {stats.failed > 0
                  ? t('contacts.import.result.insight.failed', { count: stats.failed })
                  : t('contacts.import.result.insight.noFailed')}
              </Insight>
              {stats.worstSheet && result.sheets.length > 1 && (
                <Insight tone="rose">
                  {t('contacts.import.result.insight.worstSheet', {
                    sheet: stats.worstSheet.sheetName || t('contacts.import.result.unnamedSheet'),
                    count: stats.worstSheet.failedCount,
                  })}
                </Insight>
              )}
              {stats.brokenSheets > 0 && (
                <Insight tone="rose">
                  {t('contacts.import.result.insight.brokenSheets', { count: stats.brokenSheets })}
                </Insight>
              )}
            </ul>
          </Panel>

          <Panel
            icon={<XCircle aria-hidden="true" className="size-4" />}
            title={t('contacts.import.result.reasonsTitle')}
            hint={t('contacts.import.result.reasonsHint')}
          >
            {stats.reasons.length > 0 ? (
              <ul className="space-y-3">
                {stats.reasons.slice(0, 5).map((reason) => (
                  <li key={reason.message}>
                    <div className="flex items-start justify-between gap-3 text-sm">
                      <span className="min-w-0 break-words text-foreground" dir="auto">
                        {reason.message || t('contacts.import.result.unknownError')}
                      </span>
                      <span className="shrink-0 font-semibold tabular-nums text-rose-700 dark:text-rose-300">
                        {reason.count}
                      </span>
                    </div>
                    <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-muted">
                      <div
                        className="h-full rounded-full bg-rose-500 transition-[width] duration-700 ease-out"
                        style={{ width: `${pct(reason.count, stats.totalRowErrors)}%` }}
                      />
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="flex items-center gap-2 text-sm text-muted-foreground">
                <CheckCircle2 aria-hidden="true" className="size-4 text-teal-600" />
                {t('contacts.import.result.reasonsEmpty')}
              </p>
            )}
          </Panel>
        </div>
      </div>

      {/* Campaign-level errors */}
      {result.campaignErrors.length > 0 && (
        <section className="space-y-3">
          <h3 className="px-1 text-sm font-semibold text-foreground">
            {t('contacts.import.result.campaignErrorsTitle')}
          </h3>
          <div className="grid gap-3 md:grid-cols-2">
            {result.campaignErrors.map((error, index) => (
              <div
                key={error.campaignId || `campaign-error-${index}`}
                className="flex items-start gap-3 rounded-xl border border-rose-200 bg-rose-50/60 p-4 dark:border-rose-900/70 dark:bg-rose-950/25"
              >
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
            ))}
          </div>
        </section>
      )}

      {/* Per-sheet comparison */}
      {result.sheets.length > 0 && (
        <Panel
          icon={<FileSpreadsheet aria-hidden="true" className="size-4" />}
          title={t('contacts.import.result.comparisonTitle')}
          hint={t('contacts.import.result.comparisonHint')}
          flush
        >
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-sm">
              <thead className="bg-muted/60 text-xs font-semibold text-muted-foreground">
                <tr>
                  <Th>{t('contacts.import.result.columns.sheet')}</Th>
                  <Th numeric>{t('contacts.import.result.columns.total')}</Th>
                  <Th numeric>{t('contacts.import.result.columns.imported')}</Th>
                  <Th numeric>{t('contacts.import.result.columns.warnings')}</Th>
                  <Th numeric>{t('contacts.import.result.columns.duplicates')}</Th>
                  <Th numeric>{t('contacts.import.result.columns.failed')}</Th>
                  <Th>{t('contacts.import.result.columns.rate')}</Th>
                  <Th>{t('contacts.import.result.columns.status')}</Th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {result.sheets.map((sheet) => {
                  const sheetTotal = Math.max(
                    sheet.totalRows,
                    sheet.importedCount + sheet.duplicateCount + sheet.failedCount,
                  )
                  const rate = pct(sheet.importedCount, sheetTotal)
                  const issues = sheetHasIssues(sheet)
                  return (
                    <tr key={sheet.sheetId} className="transition-colors hover:bg-muted/40">
                      <td
                        className="max-w-[220px] px-4 py-3 font-medium text-foreground"
                        dir="auto"
                      >
                        <span className="block truncate">
                          {sheet.sheetName || t('contacts.import.result.unnamedSheet')}
                        </span>
                      </td>
                      <Td>{sheetTotal}</Td>
                      <Td className="text-teal-700 dark:text-teal-300">{sheet.importedCount}</Td>
                      <Td
                        className={
                          sheet.importedWithWarningsCount > 0
                            ? 'text-amber-700 dark:text-amber-300'
                            : undefined
                        }
                      >
                        {sheet.importedWithWarningsCount}
                      </Td>
                      <Td>{sheet.duplicateCount}</Td>
                      <Td
                        className={
                          sheet.failedCount > 0 ? 'text-rose-700 dark:text-rose-300' : undefined
                        }
                      >
                        {sheet.failedCount}
                      </Td>
                      <td className="px-4 py-3">
                        <div className="flex min-w-[120px] items-center gap-2">
                          <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted">
                            <div
                              className={cn(
                                'h-full rounded-full',
                                rate >= 90
                                  ? 'bg-teal-600'
                                  : rate >= 60
                                    ? 'bg-amber-500'
                                    : 'bg-rose-500',
                              )}
                              style={{ width: `${rate}%` }}
                            />
                          </div>
                          <span
                            className="w-12 text-end text-xs font-semibold tabular-nums"
                            dir="ltr"
                          >
                            {fmtPct(rate)}
                          </span>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <StatusBadge ok={!issues} failed={!sheet.isSuccess} />
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </Panel>
      )}

      {/* Items to review */}
      {hasReviewItems && (
        <section className="space-y-3">
          <div className="flex flex-wrap items-end justify-between gap-2 px-1">
            <div>
              <h3 className="text-base font-semibold text-card-foreground">
                {t('contacts.import.result.reviewTitle')}
              </h3>
              <p className="mt-1 text-xs leading-5 text-muted-foreground">
                {t('contacts.import.result.reviewHint')}
              </p>
            </div>
          </div>
          <ul className="space-y-4">
            {stats.issueSheets.map((sheet) => (
              <SheetReview key={sheet.sheetId} sheet={sheet} />
            ))}
          </ul>
        </section>
      )}
    </div>
  )
}

const VISIBLE_ITEMS = 6

function SheetReview({ sheet }: { sheet: SheetImportSummary }) {
  const { t, i18n } = useTranslation()
  const [showAllWarnings, setShowAllWarnings] = useState(false)
  const [showAllErrors, setShowAllErrors] = useState(false)
  const Chevron = i18n.dir() === 'rtl' ? ChevronLeft : ChevronRight
  const warnings = showAllWarnings ? sheet.warnings : sheet.warnings.slice(0, VISIBLE_ITEMS)
  const errors = showAllErrors ? sheet.rowErrors : sheet.rowErrors.slice(0, VISIBLE_ITEMS)
  // Return here (not to the clients list) after opening a student profile.
  const backState = {
    from: `${paths.clientsImport}?${RESULTS_VIEW_PARAM}=${RESULTS_VIEW_VALUE}`,
    fromLabel: t('contacts.import.result.backToResults'),
  }

  const renderWarning = (warning: (typeof sheet.warnings)[number]) =>
    warning.studentId ? (
      <Link
        to={paths.studentProfile(warning.studentId)}
        state={backState}
        title={t('contacts.import.result.openStudentProfile')}
        className="group flex items-center gap-3 px-3.5 py-3 transition-colors hover:bg-amber-50/70 focus-visible:bg-amber-50/70 focus-visible:outline-none dark:hover:bg-amber-950/30 dark:focus-visible:bg-amber-950/30"
      >
        <span className="grid size-8 shrink-0 place-items-center rounded-full bg-amber-100 text-amber-800 dark:bg-amber-900/50 dark:text-amber-300">
          <UserRound aria-hidden="true" className="size-4" />
        </span>
        <span className="min-w-0 flex-1 text-sm leading-6 text-foreground" dir="auto">
          {warning.message}
        </span>
        <span className="inline-flex shrink-0 items-center gap-1 text-xs font-medium text-amber-800 group-hover:underline dark:text-amber-300">
          {t('contacts.import.result.openProfile')}
          <Chevron aria-hidden="true" className="size-3.5" />
        </span>
      </Link>
    ) : (
      <div className="flex items-center gap-3 px-3.5 py-3">
        <span className="grid size-8 shrink-0 place-items-center rounded-full bg-muted text-muted-foreground">
          <AlertTriangle aria-hidden="true" className="size-4" />
        </span>
        <span className="min-w-0 flex-1 text-sm leading-6 text-foreground" dir="auto">
          {warning.message}
        </span>
      </div>
    )

  return (
    <li className="overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border bg-muted/30 px-4 py-3">
        <div className="flex min-w-0 items-center gap-2">
          <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-card text-muted-foreground ring-1 ring-border">
            <FileSpreadsheet aria-hidden="true" className="size-4" />
          </span>
          <p className="truncate font-semibold text-card-foreground" dir="auto">
            {sheet.sheetName || t('contacts.import.result.unnamedSheet')}
          </p>
        </div>
        <div className="flex flex-wrap gap-1.5 text-[11px] font-medium">
          {sheet.warnings.length > 0 && (
            <CountChip tone="amber">
              {t('contacts.import.result.warningsCount', { count: sheet.warnings.length })}
            </CountChip>
          )}
          {sheet.rowErrors.length > 0 && (
            <CountChip tone="rose">
              {t('contacts.import.result.errorsCount', { count: sheet.rowErrors.length })}
            </CountChip>
          )}
        </div>
      </div>

      <div className="space-y-5 p-4">
        {!sheet.isSuccess && (
          <Notice tone="error">
            {sheet.errorMessage || t('contacts.import.result.sheetFailed')}
          </Notice>
        )}

        {sheet.warnings.length > 0 && (
          <div>
            <p className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-amber-800 dark:text-amber-300">
              <AlertTriangle aria-hidden="true" className="size-3.5" />
              {t('contacts.import.result.warningsTitle')}
            </p>
            {showAllWarnings && sheet.warnings.length > VISIBLE_ITEMS ? (
              <VirtualList
                items={sheet.warnings}
                getKey={(warning, index) => `${warning.studentId}-${index}`}
                renderItem={(warning) => (
                  <div className="border-b border-border">{renderWarning(warning)}</div>
                )}
                estimateSize={57}
                snapshotKey={`import-warnings:${sheet.sheetId}`}
                label={t('contacts.import.result.warningsTitle')}
                className="rounded-xl border border-border"
              />
            ) : (
              <ul className="divide-y divide-border overflow-hidden rounded-xl border border-border">
                {warnings.map((warning, index) => (
                  <li key={`${warning.studentId}-${index}`}>{renderWarning(warning)}</li>
                ))}
              </ul>
            )}
            <ShowMore
              total={sheet.warnings.length}
              expanded={showAllWarnings}
              onToggle={() => setShowAllWarnings((value) => !value)}
            />
          </div>
        )}

        {sheet.rowErrors.length > 0 && (
          <div>
            <p className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-rose-700 dark:text-rose-300">
              <XCircle aria-hidden="true" className="size-3.5" />
              {t('contacts.import.result.rowErrorsTitle')}
            </p>
            {showAllErrors && sheet.rowErrors.length > VISIBLE_ITEMS ? (
              <div className="overflow-x-auto rounded-xl border border-border">
                <VirtualList
                  items={sheet.rowErrors}
                  getKey={(error, index) => `${error.rowNumber}-${index}`}
                  estimateSize={45}
                  snapshotKey={`import-errors:${sheet.sheetId}`}
                  label={t('contacts.import.result.rowErrorsTitle')}
                  className="min-w-[420px]"
                  header={
                    <div
                      className={cn(
                        ERROR_GRID,
                        'bg-muted text-xs font-semibold text-muted-foreground',
                      )}
                    >
                      <span className="px-4 py-2.5">{t('contacts.import.result.columns.row')}</span>
                      <span className="px-4 py-2.5">
                        {t('contacts.import.result.columns.identifier')}
                      </span>
                      <span className="px-4 py-2.5">
                        {t('contacts.import.result.columns.issue')}
                      </span>
                    </div>
                  }
                  renderItem={(error) => (
                    <div className={cn(ERROR_GRID, 'border-b border-border text-sm')}>
                      <span className="px-4 py-2.5 tabular-nums text-muted-foreground">
                        {error.rowNumber}
                      </span>
                      <span className="break-words px-4 py-2.5 text-foreground" dir="auto">
                        {error.identifier || '—'}
                      </span>
                      <span
                        className="break-words px-4 py-2.5 text-rose-700 dark:text-rose-300"
                        dir="auto"
                      >
                        {error.message || t('contacts.import.result.unknownError')}
                      </span>
                    </div>
                  )}
                />
              </div>
            ) : (
              <div className="overflow-x-auto rounded-xl border border-border">
                <table className="w-full min-w-[420px] text-sm">
                  <thead className="bg-muted/60 text-xs font-semibold text-muted-foreground">
                    <tr>
                      <Th>{t('contacts.import.result.columns.row')}</Th>
                      <Th>{t('contacts.import.result.columns.identifier')}</Th>
                      <Th>{t('contacts.import.result.columns.issue')}</Th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {errors.map((error, index) => (
                      <tr key={`${error.rowNumber}-${index}`} className="align-top">
                        <td className="px-4 py-2.5 tabular-nums text-muted-foreground">
                          {error.rowNumber}
                        </td>
                        <td
                          className="max-w-[180px] break-words px-4 py-2.5 text-foreground"
                          dir="auto"
                        >
                          {error.identifier || '—'}
                        </td>
                        <td
                          className="break-words px-4 py-2.5 text-rose-700 dark:text-rose-300"
                          dir="auto"
                        >
                          {error.message || t('contacts.import.result.unknownError')}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            <ShowMore
              total={sheet.rowErrors.length}
              expanded={showAllErrors}
              onToggle={() => setShowAllErrors((value) => !value)}
            />
          </div>
        )}
      </div>
    </li>
  )
}

// Row number, identifier, issue
const ERROR_GRID = 'grid grid-cols-[5rem_minmax(0,180px)_minmax(0,1fr)] items-start'

function ShowMore({
  total,
  expanded,
  onToggle,
}: {
  total: number
  expanded: boolean
  onToggle: () => void
}) {
  const { t } = useTranslation()
  if (total <= VISIBLE_ITEMS) return null
  return (
    <button
      type="button"
      onClick={onToggle}
      className="mt-2 text-xs font-medium text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
    >
      {expanded
        ? t('contacts.import.result.showLess')
        : t('contacts.import.result.showAll', { count: total })}
    </button>
  )
}

function Donut({ segments, total, rate }: { segments: Segment[]; total: number; rate: number }) {
  const { t } = useTranslation()
  const { stops, offset } = segments
    .filter((segment) => segment.value > 0)
    .reduce<{ stops: string[]; offset: number }>(
      (acc, segment) => {
        const end = acc.offset + pct(segment.value, total)
        acc.stops.push(`${SEGMENT_COLORS[segment.tone].hex} ${acc.offset}% ${end}%`)
        return { stops: acc.stops, offset: end }
      },
      { stops: [], offset: 0 },
    )
  const background = stops.length
    ? `conic-gradient(${stops.join(', ')}, var(--border) ${offset}% 100%)`
    : 'var(--border)'

  return (
    <div className="flex items-center justify-center">
      <div
        className="grid size-40 shrink-0 place-items-center rounded-full p-3"
        style={{ background }}
        role="img"
        aria-label={`${t('contacts.import.result.successRate')}: ${fmtPct(rate)}`}
      >
        <div className="grid size-full place-items-center rounded-full bg-card text-center shadow-inner">
          <div>
            <p className="text-3xl font-bold tabular-nums text-card-foreground" dir="ltr">
              {fmtPct(rate)}
            </p>
            <p className="mt-0.5 text-[11px] font-medium text-muted-foreground">
              {t('contacts.import.result.successRate')}
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}

function StackedBar({ segments, total }: { segments: Segment[]; total: number }) {
  return (
    <div className="flex h-3.5 overflow-hidden rounded-full bg-muted" aria-hidden="true">
      {segments.map((segment) =>
        segment.value > 0 ? (
          <div
            key={segment.key}
            className={cn(
              'h-full transition-[width] duration-700 ease-out',
              SEGMENT_COLORS[segment.tone].dot,
            )}
            style={{ width: `${pct(segment.value, total)}%` }}
          />
        ) : null,
      )}
    </div>
  )
}

function BreakdownRow({ segment, total }: { segment: Segment; total: number }) {
  const share = pct(segment.value, total)
  return (
    <li className="flex items-center gap-3 text-sm">
      <span
        className={cn('size-2.5 shrink-0 rounded-full', SEGMENT_COLORS[segment.tone].dot)}
        aria-hidden="true"
      />
      <span className="min-w-0 flex-1 truncate text-muted-foreground">{segment.label}</span>
      <span className="font-semibold tabular-nums text-card-foreground">{segment.value}</span>
      <span className="w-14 text-end text-xs tabular-nums text-muted-foreground" dir="ltr">
        {fmtPct(share)}
      </span>
    </li>
  )
}

function RateTile({
  label,
  hint,
  value,
  tone,
}: {
  label: string
  hint: string
  value: number
  tone: Tone
}) {
  return (
    <div className={cn('rounded-xl p-3.5', SEGMENT_COLORS[tone].soft)}>
      <p className="text-xs font-medium text-muted-foreground">{label}</p>
      <p
        className={cn('mt-1 text-2xl font-bold tabular-nums', SEGMENT_COLORS[tone].text)}
        dir="ltr"
      >
        {fmtPct(value)}
      </p>
      <p className="mt-0.5 text-[11px] leading-4 text-muted-foreground">{hint}</p>
    </div>
  )
}

function KpiCard({
  icon,
  label,
  value,
  note,
  percent,
  tone,
}: {
  icon: ReactNode
  label: string
  value: number
  note: string
  percent?: number
  tone: Tone
}) {
  const color = SEGMENT_COLORS[tone]
  return (
    <div className="min-w-0 bg-card p-4">
      <div className="flex items-center gap-2">
        <span
          className={cn(
            'grid size-7 shrink-0 place-items-center rounded-lg',
            color.soft,
            color.text,
          )}
        >
          {icon}
        </span>
        <p className="min-w-0 text-xs font-medium leading-4 text-muted-foreground">{label}</p>
      </div>
      <div className="mt-3 flex items-baseline gap-2">
        <p
          className={cn(
            'text-2xl font-bold tabular-nums tracking-tight sm:text-[1.7rem]',
            tone === 'zinc' ? 'text-card-foreground' : color.text,
          )}
        >
          {value}
        </p>
        {percent !== undefined && (
          <span className="text-xs font-semibold tabular-nums text-muted-foreground" dir="ltr">
            {fmtPct(percent)}
          </span>
        )}
      </div>
      {percent !== undefined && (
        <div className="mt-2 h-1 overflow-hidden rounded-full bg-muted">
          <div className={cn('h-full rounded-full', color.dot)} style={{ width: `${percent}%` }} />
        </div>
      )}
      <p className="mt-2 text-[11px] leading-4 text-muted-foreground">{note}</p>
    </div>
  )
}

function Panel({
  icon,
  title,
  hint,
  flush,
  children,
}: {
  icon: ReactNode
  title: string
  hint?: string
  flush?: boolean
  children: ReactNode
}) {
  return (
    <section className="ui-panel-enter overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
      <div className={cn('flex items-start gap-3 px-5 pt-5 sm:px-6', flush ? 'pb-4' : 'pb-0')}>
        <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-muted text-muted-foreground">
          {icon}
        </span>
        <div className="min-w-0">
          <h3 className="text-base font-semibold text-card-foreground">{title}</h3>
          {hint && <p className="mt-0.5 text-xs leading-5 text-muted-foreground">{hint}</p>}
        </div>
      </div>
      <div className={flush ? 'border-t border-border' : 'p-5 sm:p-6'}>{children}</div>
    </section>
  )
}

function Insight({ tone, children }: { tone: Tone; children: ReactNode }) {
  return (
    <li className="flex items-start gap-2.5 text-sm leading-6 text-foreground">
      <span
        className={cn('mt-2 size-2 shrink-0 rounded-full', SEGMENT_COLORS[tone].dot)}
        aria-hidden="true"
      />
      <span className="min-w-0" dir="auto">
        {children}
      </span>
    </li>
  )
}

function StatusBadge({ ok, failed }: { ok: boolean; failed: boolean }) {
  const { t } = useTranslation()
  const style = failed
    ? 'bg-rose-50 text-rose-800 ring-rose-200 dark:bg-rose-950/40 dark:text-rose-300 dark:ring-rose-900'
    : ok
      ? 'bg-teal-50 text-teal-800 ring-teal-200 dark:bg-teal-950/40 dark:text-teal-300 dark:ring-teal-900'
      : 'bg-amber-50 text-amber-800 ring-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:ring-amber-900'
  const label = failed
    ? t('contacts.import.result.sheetFailedShort')
    : ok
      ? t('contacts.import.result.statusSuccess')
      : t('contacts.import.result.statusProblems')
  return (
    <span
      className={cn(
        'inline-flex whitespace-nowrap rounded-full px-2.5 py-1 text-[11px] font-medium ring-1 ring-inset',
        style,
      )}
    >
      {label}
    </span>
  )
}

function CountChip({ tone, children }: { tone: 'amber' | 'rose'; children: ReactNode }) {
  return (
    <span
      className={cn(
        'rounded-full px-2.5 py-1 ring-1 ring-inset',
        tone === 'amber'
          ? 'bg-amber-50 text-amber-800 ring-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:ring-amber-900'
          : 'bg-rose-50 text-rose-800 ring-rose-200 dark:bg-rose-950/40 dark:text-rose-300 dark:ring-rose-900',
      )}
    >
      {children}
    </span>
  )
}

function Th({ children, numeric }: { children: ReactNode; numeric?: boolean }) {
  return (
    <th
      scope="col"
      className={cn('whitespace-nowrap px-4 py-2.5', numeric ? 'text-center' : 'text-start')}
    >
      {children}
    </th>
  )
}

function Td({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <td
      className={cn('px-4 py-3 text-center font-semibold tabular-nums text-foreground', className)}
    >
      {children}
    </td>
  )
}

function MetaPill({ icon, label, value }: { icon: ReactNode; label: string; value: string }) {
  return (
    <span className="inline-flex max-w-full items-center gap-2 rounded-full bg-muted px-3 py-1.5 text-xs ring-1 ring-border">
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
