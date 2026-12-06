import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import type { ReactNode } from 'react'
import { CheckCircle2, Download, FileSpreadsheet, Plus } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { paths } from '@/app/router/paths'
import { downloadErrorRows } from '../constants'
import type { ImportResult } from '../types'

interface ResultStepProps {
  result: ImportResult
  campaignId?: string
  campaignName?: string
  onAnother: () => void
}

export function ResultStep({ result, campaignId, campaignName, onAnother }: ResultStepProps) {
  const { t } = useTranslation()
  const clientsUrl = campaignId
    ? `${paths.clients}?campaignId=${encodeURIComponent(campaignId)}`
    : paths.clients

  return (
    <div className="mx-auto max-w-2xl">
      <div className="flex flex-col items-center gap-3 rounded-2xl border border-slate-200 bg-white px-5 py-8 text-center shadow-sm">
        <span className="grid size-14 place-items-center rounded-full bg-teal-50 text-teal-600">
          <CheckCircle2 aria-hidden="true" className="size-7" />
        </span>
        <h2 className="text-xl font-bold text-slate-900">
          {t('contacts.import.result.title', { count: result.importedCount })}
        </h2>

        <dl className="mt-2 w-full divide-y divide-slate-100 rounded-xl bg-rose-50/50 px-4 text-start text-sm">
          <SummaryRow
            label={t('contacts.import.result.campaign')}
            value={campaignName || t('contacts.import.result.noCampaign')}
          />
          <SummaryRow
            label={t('contacts.import.result.duplicates')}
            value={String(result.duplicateCount)}
          />
          <SummaryRow
            label={t('contacts.import.result.errors')}
            value={
              <span className="inline-flex flex-wrap items-center justify-end gap-2">
                <span className="tabular-nums">{result.errorCount}</span>
                {result.errorCount > 0 && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="h-7 bg-white text-xs"
                    onClick={() => downloadErrorRows(result.errors)}
                  >
                    <Download aria-hidden="true" className="size-3.5" />
                    {t('contacts.import.result.downloadErrors')}
                  </Button>
                )}
              </span>
            }
          />
        </dl>

        <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
          <Button type="button" variant="outline" onClick={onAnother}>
            <Plus aria-hidden="true" />
            {t('contacts.import.result.another')}
          </Button>
          <Link
            to={paths.clients}
            className="inline-flex h-9 items-center justify-center rounded-lg border bg-background px-4 text-sm font-medium transition-colors hover:bg-accent hover:text-accent-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
          >
            <FileSpreadsheet aria-hidden="true" className="size-4" />
            {t('contacts.import.result.view')}
          </Link>
          {campaignId && (
            <Link
              to={clientsUrl}
              className="inline-flex h-9 items-center justify-center rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
            >
              {t('contacts.import.result.filter')}
            </Link>
          )}
        </div>
      </div>
    </div>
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
