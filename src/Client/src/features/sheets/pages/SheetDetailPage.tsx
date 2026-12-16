import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { ArrowRight, FileSpreadsheet, ListChecks, Settings2 } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { PageHeader } from '@/components/common/PageHeader'
import { EmptyState } from '@/components/common/EmptyState'
import { ErrorState } from '@/components/common/ErrorState'
import { paths } from '@/app/router/paths'
import { useQuestionLookups } from '@/features/lookups'
import { useCampaign } from '@/features/campaigns'
import { useSheet } from '../api/sheets.queries'
import { QuestionEditor } from '../components/QuestionEditor'
import type { SheetQuestion } from '../types'

/**
 * شيت واحد من ملف الحملة (GET /api/sheets/{id}): أعمدته = الأسئلة.
 * لكل سؤال نعرض إعداده الحالي، ويمكن تعديله (PUT .../questions/{questionId}) من نفس الصفحة.
 */
export function SheetDetailPage() {
  const { t } = useTranslation()
  const { campaignId = '', sheetId = '' } = useParams<{ campaignId: string; sheetId: string }>()
  const sheetQuery = useSheet(sheetId)
  // العنوان فقط للتنقل؛ فشله لا يمنع عرض الشيت
  const campaignQuery = useCampaign(campaignId)
  const lookupsQuery = useQuestionLookups()
  const [editingId, setEditingId] = useState<string | null>(null)

  const campaignTitle = campaignQuery.data?.title || t('campaigns.untitled')
  const breadcrumb = `${t('campaigns.breadcrumb')} / ${campaignTitle}`

  if (sheetQuery.isLoading) {
    return (
      <section className="space-y-5">
        <PageHeader backTo={paths.campaign(campaignId)}
        breadcrumb={breadcrumb} title={t('sheets.title')} />
        <div
          className="space-y-3 rounded-2xl border border-slate-200 bg-white p-6"
          aria-busy="true"
        >
          {Array.from({ length: 4 }, (_, index) => (
            <div key={index} className="h-16 animate-pulse rounded-lg bg-slate-100" />
          ))}
        </div>
      </section>
    )
  }

  if (sheetQuery.isError || !sheetQuery.data) {
    return (
      <section className="space-y-5">
        <PageHeader backTo={paths.campaign(campaignId)}
        breadcrumb={breadcrumb} title={t('sheets.title')} />
        <div className="rounded-2xl border border-slate-200 bg-white">
          <ErrorState
            error={sheetQuery.error ?? { status: 404, message: t('sheets.notFound') }}
            onRetry={() => void sheetQuery.refetch()}
          />
        </div>
        <BackToCampaign campaignId={campaignId} />
      </section>
    )
  }

  const sheet = sheetQuery.data
  const configured = sheet.questions.filter((question) => question.type).length

  return (
    <section className="space-y-5">
      <PageHeader
        backTo={paths.campaign(campaignId)}
        breadcrumb={breadcrumb}
        title={sheet.name || t('sheets.title')}
        description={t('sheets.subtitle')}
      />

      <section className="rounded-2xl border border-slate-200 bg-white shadow-sm">
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-4 py-4 sm:px-5">
          <div>
            <h2 className="flex items-center gap-2 font-semibold text-slate-900">
              <ListChecks aria-hidden="true" className="size-4 text-slate-400" />
              {t('sheets.questions')}
            </h2>
            <p className="mt-1 text-xs leading-6 text-slate-500">{t('sheets.questionsHint')}</p>
          </div>
          {sheet.questions.length > 0 && (
            <Badge variant={configured === sheet.questions.length ? 'success' : 'warning'}>
              {t('sheets.configuredCount', { configured, total: sheet.questions.length })}
            </Badge>
          )}
        </header>

        {lookupsQuery.isError && (
          <p role="alert" className="px-5 pt-4 text-sm text-destructive">
            {t('sheets.lookupsError')}
          </p>
        )}

        {sheet.questions.length === 0 ? (
          <EmptyState
            icon={FileSpreadsheet}
            title={t('sheets.noQuestions')}
            description={t('sheets.noQuestionsHint')}
          />
        ) : (
          <ol className="divide-y divide-slate-100">
            {sheet.questions.map((question, index) => (
              <li key={question.id} className="px-4 py-4 sm:px-5" data-question={question.id}>
                <QuestionSummary
                  question={question}
                  number={index + 1}
                  editing={editingId === question.id}
                  // الإعداد يحتاج قوائم الوسوم والحقول
                  canEdit={Boolean(lookupsQuery.data)}
                  onEdit={() => setEditingId(question.id)}
                />
                {editingId === question.id && lookupsQuery.data && (
                  <QuestionEditor
                    sheetId={sheet.id}
                    question={question}
                    fields={lookupsQuery.data.fields ?? []}
                    tags={lookupsQuery.data.tags ?? []}
                    onClose={() => setEditingId(null)}
                  />
                )}
              </li>
            ))}
          </ol>
        )}
      </section>

      <BackToCampaign campaignId={campaignId} />
    </section>
  )
}

function QuestionSummary({
  question,
  number,
  editing,
  canEdit,
  onEdit,
}: {
  question: SheetQuestion
  number: number
  editing: boolean
  canEdit: boolean
  onEdit: () => void
}) {
  const { t } = useTranslation()
  return (
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div className="min-w-0 flex-1 space-y-2">
        <p className="font-medium text-slate-900">
          <span className="me-2 text-xs text-slate-400">{number}.</span>
          <span dir="auto">{question.text}</span>
        </p>
        <div className="flex flex-wrap items-center gap-1.5 text-xs">
          {question.type ? (
            <Badge variant="info">{t(`sheets.types.${question.type}`)}</Badge>
          ) : (
            <Badge variant="warning">{t('sheets.notConfigured')}</Badge>
          )}
          {question.target && question.type !== 'Skip' && (
            <Badge variant="neutral">{t(`sheets.targets.${question.target}`)}</Badge>
          )}
          {question.fieldDisplayName && (
            <Badge variant="neutral">
              {t('sheets.savedIn', { field: question.fieldDisplayName })}
            </Badge>
          )}
        </div>
        {question.options && question.options.length > 0 && (
          <ul className="space-y-1 text-xs text-slate-600">
            {question.options.map((option) => (
              <li key={option.id} className="flex flex-wrap items-center gap-1.5">
                <span className="font-medium text-slate-700" dir="auto">
                  {option.optionText}
                </span>
                {option.tags.map((tag) => (
                  <span
                    key={tag.id}
                    className="rounded-full bg-slate-100 px-2 py-0.5 text-slate-600"
                    dir="auto"
                  >
                    {tag.name}
                  </span>
                ))}
              </li>
            ))}
          </ul>
        )}
      </div>
      {!editing && (
        <Button type="button" variant="outline" size="sm" onClick={onEdit} disabled={!canEdit}>
          <Settings2 aria-hidden="true" />
          {question.type ? t('sheets.editQuestion') : t('sheets.configureQuestion')}
        </Button>
      )}
    </div>
  )
}

function BackToCampaign({ campaignId }: { campaignId: string }) {
  const { t } = useTranslation()
  return (
    <Link
      to={campaignId ? paths.campaign(campaignId) : paths.campaigns}
      className="inline-flex items-center gap-2 text-sm font-medium text-primary hover:underline"
    >
      <ArrowRight aria-hidden="true" className="size-4" />
      {t('sheets.backToCampaign')}
    </Link>
  )
}
