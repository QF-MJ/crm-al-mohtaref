import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Loader2, Pencil } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { describeApiError } from '@/api/errors'
import { cn } from '@/lib/utils'
import type { CampaignSheet } from '@/features/campaigns'
import type { LookupItem } from '@/features/lookups'
import { useSheet } from '../api/import.queries'
import type { QuestionConfig, SheetQuestion } from '../types'
import { QuestionEditor } from './QuestionEditor'
import { Notice, StepFooter } from './StepParts'

interface MappingStepProps {
  sheets: CampaignSheet[]
  tags: LookupItem[]
  fields: LookupItem[]
  /** تعديل ربط الأسئلة: مدير التسويق أو مدير الإدارة فقط */
  canManage: boolean
  onBack: () => void
  onNext: () => void
}

export function MappingStep({
  sheets,
  tags,
  fields,
  canManage,
  onBack,
  onNext,
}: MappingStepProps) {
  const { t } = useTranslation()
  const [activeSheetId, setActiveSheetId] = useState(sheets[0]?.id ?? '')
  const [editingId, setEditingId] = useState<string | null>(null)
  // GET /sheets/{id} نفسه مقصور على مدير التسويق أو الإدارة (GetSheetQuery)، فلا نطلبه لغيرهم
  const sheetQuery = useSheet(canManage && activeSheetId ? activeSheetId : undefined)
  const questions = sheetQuery.data?.questions ?? []

  if (!canManage) {
    return (
      <div className="space-y-5">
        <Notice tone="info">{t('contacts.import.mapping.readOnly')}</Notice>
        <StepFooter>
          <Button type="button" variant="outline" onClick={onBack}>
            {t('contacts.import.back')}
          </Button>
          <Button type="button" onClick={onNext}>
            {t('contacts.import.nextImport')}
          </Button>
        </StepFooter>
      </div>
    )
  }

  const mapped = questions.filter((question) => question.config && question.config.type !== 'Skip')
  const unmapped = questions.filter((question) => !question.config)

  const selectSheet = (sheetId: string) => {
    setActiveSheetId(sheetId)
    setEditingId(null)
  }

  return (
    <div className="space-y-5">
      <p className="text-sm text-slate-600">{t('contacts.import.mapping.description')}</p>

      <div
        role="tablist"
        aria-label={t('contacts.import.mapping.sheetsLabel')}
        className="flex flex-wrap gap-1 rounded-xl bg-slate-100 p-1"
      >
        {sheets.map((sheet) => {
          const active = sheet.id === activeSheetId
          return (
            <button
              key={sheet.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => selectSheet(sheet.id)}
              className={cn(
                'rounded-lg px-3 py-2 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50',
                active ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-700',
              )}
              dir="auto"
            >
              {sheet.name}
            </button>
          )
        })}
      </div>

      <div role="tabpanel" className="space-y-4">
        {sheetQuery.isPending && (
          <p className="flex items-center gap-2 text-sm text-slate-500">
            <Loader2 aria-hidden="true" className="size-4 animate-spin" />
            {t('contacts.import.mapping.loading')}
          </p>
        )}

        {sheetQuery.isError && (
          <Notice tone="error">
            {describeApiError(sheetQuery.error, t, 'contacts.import.errors.sheet')}
          </Notice>
        )}

        {sheetQuery.isSuccess && questions.length === 0 && (
          <Notice tone="info">{t('contacts.import.mapping.noQuestions')}</Notice>
        )}

        {sheetQuery.isSuccess && questions.length > 0 && (
          <>
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <Badge variant="success">
                {t('contacts.import.mapping.mappedCount', { count: mapped.length })}
              </Badge>
              {unmapped.length > 0 && (
                <Badge variant="warning">
                  {t('contacts.import.mapping.unmappedCount', { count: unmapped.length })}
                </Badge>
              )}
            </div>

            {unmapped.length > 0 && (
              <Notice tone="warning">{t('contacts.import.mapping.unmappedNote')}</Notice>
            )}

            <ul className="divide-y divide-slate-100 rounded-xl border border-slate-200 bg-white">
              {questions.map((question) => (
                <li key={question.id} className="space-y-3 px-4 py-3">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0 flex-1 space-y-1">
                      <p className="font-medium text-slate-800" dir="auto">
                        {question.text}
                      </p>
                      <p className="text-xs text-slate-500">
                        <ConfigSummary config={question.config} />
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <QuestionStatus question={question} />
                      {editingId !== question.id && (
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => setEditingId(question.id)}
                        >
                          <Pencil aria-hidden="true" />
                          {question.config
                            ? t('contacts.import.mapping.edit')
                            : t('contacts.import.mapping.map')}
                        </Button>
                      )}
                    </div>
                  </div>

                  {editingId === question.id && (
                    <QuestionEditor
                      sheetId={activeSheetId}
                      question={question}
                      tags={tags}
                      fields={fields}
                      onClose={() => setEditingId(null)}
                    />
                  )}
                </li>
              ))}
            </ul>

            <Notice tone="info">{t('contacts.import.mapping.phoneNote')}</Notice>
          </>
        )}
      </div>

      <StepFooter>
        <Button type="button" variant="outline" onClick={onBack}>
          {t('contacts.import.back')}
        </Button>
        <Button type="button" onClick={onNext}>
          {t('contacts.import.nextImport')}
        </Button>
      </StepFooter>
    </div>
  )
}

function ConfigSummary({ config }: { config: QuestionConfig | null }) {
  const { t } = useTranslation()
  if (!config) return <>{t('contacts.import.mapping.notMappedHint')}</>
  if (config.type === 'Skip') return <>{t('contacts.import.mapping.skipHint')}</>

  const parts = [
    t(`contacts.import.mapping.types.${config.type}`),
    config.target ? t(`contacts.import.mapping.targets.${config.target}`) : '',
    config.type === 'Text'
      ? config.fieldName
      : t('contacts.import.mapping.optionsCount', { count: config.options.length }),
  ].filter(Boolean)

  return <>{parts.join(' · ')}</>
}

function QuestionStatus({ question }: { question: SheetQuestion }) {
  const { t } = useTranslation()
  if (!question.config) {
    return <Badge variant="warning">{t('contacts.import.mapping.status.unmapped')}</Badge>
  }
  if (question.config.type === 'Skip') {
    return <Badge variant="neutral">{t('contacts.import.mapping.status.skipped')}</Badge>
  }
  return <Badge variant="success">{t('contacts.import.mapping.status.mapped')}</Badge>
}
