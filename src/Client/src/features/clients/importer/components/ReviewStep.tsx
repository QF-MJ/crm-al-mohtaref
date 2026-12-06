import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  Download,
  Loader2,
  UsersRound,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { downloadErrorRows } from '../constants'
import type { ImportReviewResult } from '../types'
import { StepFooter } from './SourceStep'

interface ReviewStepProps {
  review: ImportReviewResult
  onBack: () => void
  onImport: () => void
  isImporting: boolean
  error: string
}

export function ReviewStep({ review, onBack, onImport, isImporting, error }: ReviewStepProps) {
  const { t } = useTranslation()
  const [showAllDuplicates, setShowAllDuplicates] = useState(false)

  const visibleDuplicates = showAllDuplicates ? review.duplicates : review.duplicates.slice(0, 3)
  const hiddenDuplicates = Math.max(0, review.duplicates.length - visibleDuplicates.length)

  return (
    <div className="space-y-5">
      <p className="text-sm text-slate-600">{t('contacts.import.review.description')}</p>

      <dl className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        <StatCard label={t('contacts.import.review.total')} value={review.totalRows} tone="slate" />
        <StatCard label={t('contacts.import.review.ready')} value={review.readyCount} tone="teal" />
        <StatCard
          label={t('contacts.import.review.duplicates')}
          value={review.duplicateCount}
          tone="amber"
        />
        <StatCard
          label={t('contacts.import.review.errors')}
          value={review.errorCount}
          tone="rose"
        />
      </dl>

      {review.duplicates.length > 0 && (
        <section className="rounded-xl border border-amber-200 bg-amber-50/40">
          <header className="border-b border-amber-100 px-4 py-3">
            <h3 className="flex items-center gap-2 text-sm font-semibold text-amber-900">
              <UsersRound aria-hidden="true" className="size-4" />
              {t('contacts.import.review.duplicatesTitle', { count: review.duplicateCount })}
            </h3>
            <p className="mt-1 text-xs leading-6 text-amber-800/80">
              {t('contacts.import.review.duplicatesHint')}
            </p>
          </header>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[520px] text-start text-sm">
              <thead className="bg-amber-50/80 text-xs font-medium text-amber-900/70">
                <tr>
                  <th scope="col" className="px-4 py-2.5 text-start">
                    {t('contacts.import.review.row')}
                  </th>
                  <th scope="col" className="px-4 py-2.5 text-start">
                    {t('contacts.import.review.name')}
                  </th>
                  <th scope="col" className="px-4 py-2.5 text-start">
                    {t('contacts.import.review.reason')}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-amber-100 bg-white/70">
                {visibleDuplicates.map((duplicate) => (
                  <tr key={`${duplicate.row}-${duplicate.name}`}>
                    <td className="px-4 py-2.5 tabular-nums text-slate-500">{duplicate.row}</td>
                    <td className="px-4 py-2.5 font-medium text-slate-800" dir="auto">
                      {duplicate.name}
                    </td>
                    <td className="px-4 py-2.5">
                      <span className="inline-flex rounded-full bg-amber-100 px-2.5 py-1 text-xs font-medium text-amber-900">
                        {duplicate.reason}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {(hiddenDuplicates > 0 || showAllDuplicates) && (
            <div className="border-t border-amber-100 px-4 py-2">
              <button
                type="button"
                onClick={() => setShowAllDuplicates((current) => !current)}
                className="text-xs font-medium text-amber-900 underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
              >
                {showAllDuplicates
                  ? t('contacts.import.review.showLess')
                  : t('contacts.import.review.showMore', { count: hiddenDuplicates })}
              </button>
            </div>
          )}
        </section>
      )}

      {review.errors.length > 0 && (
        <section className="rounded-xl border border-rose-200 bg-rose-50/40">
          <header className="flex flex-wrap items-start justify-between gap-2 border-b border-rose-100 px-4 py-3">
            <div>
              <h3 className="flex items-center gap-2 text-sm font-semibold text-rose-900">
                <AlertTriangle aria-hidden="true" className="size-4" />
                {t('contacts.import.review.errorsTitle', { count: review.errorCount })}
              </h3>
              <p className="mt-1 text-xs leading-6 text-rose-800/80">
                {t('contacts.import.review.errorsHint')}
              </p>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="bg-white"
              onClick={() => downloadErrorRows(review.errors)}
            >
              <Download aria-hidden="true" />
              {t('contacts.import.review.downloadErrors')}
            </Button>
          </header>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[420px] text-start text-sm">
              <thead className="bg-rose-50/80 text-xs font-medium text-rose-900/70">
                <tr>
                  <th scope="col" className="px-4 py-2.5 text-start">
                    {t('contacts.import.review.row')}
                  </th>
                  <th scope="col" className="px-4 py-2.5 text-start">
                    {t('contacts.import.review.issue')}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-rose-100 bg-white/70">
                {review.errors.map((row) => (
                  <tr key={row.row}>
                    <td className="px-4 py-2.5 tabular-nums text-slate-500">{row.row}</td>
                    <td className="px-4 py-2.5">
                      <span className="inline-flex rounded-full bg-rose-100 px-2.5 py-1 text-xs font-medium text-rose-900">
                        {row.issue}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {isImporting && (
        <div
          role="status"
          aria-live="polite"
          className="flex items-center gap-3 rounded-xl border border-teal-200 bg-teal-50/60 px-4 py-3 text-sm text-teal-900"
        >
          <Loader2 aria-hidden="true" className="size-4 animate-spin" />
          <div className="min-w-0 flex-1">
            <p className="font-medium">
              {t('contacts.import.review.importing', { count: review.readyCount })}
            </p>
            <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-teal-100">
              <div className="h-full w-1/2 animate-pulse rounded-full bg-teal-600" />
            </div>
          </div>
        </div>
      )}

      {review.readyCount === 0 && (
        <p className="flex items-start gap-2 text-sm text-amber-700">
          <AlertCircle aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
          {t('contacts.import.review.noReady')}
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
        <Button type="button" variant="outline" onClick={onBack} disabled={isImporting}>
          {t('contacts.import.back')}
        </Button>
        <Button type="button" onClick={onImport} disabled={isImporting || review.readyCount === 0}>
          {isImporting ? (
            <Loader2 aria-hidden="true" className="animate-spin" />
          ) : (
            <CheckCircle2 aria-hidden="true" />
          )}
          {t('contacts.import.review.import', { count: review.readyCount })}
        </Button>
      </StepFooter>
    </div>
  )
}

function StatCard({
  label,
  value,
  tone,
}: {
  label: string
  value: number
  tone: 'slate' | 'teal' | 'amber' | 'rose'
}) {
  const tones = {
    slate: 'text-slate-900',
    teal: 'text-teal-700',
    amber: 'text-amber-600',
    rose: 'text-rose-600',
  } as const

  return (
    <div className="rounded-xl border border-slate-200 bg-white px-4 py-3 shadow-sm">
      <dt className="text-xs text-slate-500">{label}</dt>
      <dd className={`mt-1 text-2xl font-bold tabular-nums ${tones[tone]}`}>{value}</dd>
    </div>
  )
}
