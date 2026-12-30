import type { ReactNode } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { ArrowRight, FileText, Info, ListChecks, Pencil } from 'lucide-react'
import { buttonVariants } from '@/components/ui/button'
import { PageHeader } from '@/components/common/PageHeader'
import { ErrorState } from '@/components/common/ErrorState'
import { paths } from '@/app/router/paths'
import { useAccess } from '@/permissions/useAccess'
import { useAuthStore } from '@/stores/auth.store'
import { useIssue } from '../api/issues.queries'
import { IssueStatusBadge } from '../components/IssueStatusBadge'
import { IssueStatusCard } from '../components/IssueStatusCard'
import { IssueResolutionCard } from '../components/IssueResolutionCard'
import { EscalationBadge, IssueEscalationCard } from '../components/IssueEscalationCard'
import { issuePermissions } from '../lib/issueAccess'
import { issueTypeLabel } from '../lib/labels'

// شاشة 24 في التصميم (تفاصيل القضية) بما يعيده GET /api/issues/{id}.
// بقرار صاحب البزنس: لا رقم ولا تاريخ تسجيل ولا سجل إجراءات؛ الحل النهائي يُوثّق في ملاحظة الحل.
// العملاء مرتبطون بالمهمة (مهمة فرعية لكل عميل)، فيُفتحون من رابط المهمة.
export function IssueDetailPage() {
  const { t } = useTranslation()
  const { issueId } = useParams<{ issueId: string }>()
  const access = useAccess()
  const userId = useAuthStore((state) => state.user?.id)
  const issueQuery = useIssue(issueId)

  if (issueQuery.isLoading) {
    return (
      <section className="space-y-5">
        <PageHeader
          backTo={paths.issues}
          breadcrumb={t('issues.breadcrumb')}
          title={t('issues.detailsTitle')}
        />
        <div className="space-y-3 rounded-2xl border border-border bg-card p-6" aria-busy="true">
          {Array.from({ length: 5 }, (_, index) => (
            <div key={index} className="h-10 animate-pulse rounded-lg bg-muted" />
          ))}
        </div>
      </section>
    )
  }

  if (!issueId || issueQuery.isError || !issueQuery.data) {
    return (
      <section className="space-y-5">
        <PageHeader
          backTo={paths.issues}
          breadcrumb={t('issues.breadcrumb')}
          title={t('issues.detailsTitle')}
        />
        <div className="rounded-2xl border border-border bg-card">
          <ErrorState
            error={issueQuery.error ?? { status: 404, message: t('issues.notFound') }}
            onRetry={issueId ? () => void issueQuery.refetch() : undefined}
          />
        </div>
        <BackLink />
      </section>
    )
  }

  const issue = issueQuery.data
  const title = issue.title || t('issues.untitled')
  const { canEdit, canWork } = issuePermissions(access, userId, issue)

  return (
    <section className="space-y-5">
      <PageHeader
        backTo={paths.issues}
        breadcrumb={t('issues.breadcrumb')}
        title={title}
        description={t('issues.detailsSubtitle')}
        actions={
          <div className="flex flex-wrap items-center gap-3">
            <IssueStatusBadge status={issue.status} fallbackLabel={issue.statusLabel} />
            {canEdit && (
              <Link to={paths.issueEdit(issue.id)} className={buttonVariants()}>
                <Pencil aria-hidden="true" />
                {t('actions.edit')}
              </Link>
            )}
          </div>
        }
      />

      <section className="rounded-2xl border border-border bg-card p-5 shadow-sm sm:p-6">
        <h2 className="flex items-center gap-2 font-semibold text-foreground">
          <Info aria-hidden="true" className="size-4 text-muted-foreground" />
          {t('issues.summary')}
        </h2>
        <dl className="mt-4 grid gap-4 sm:grid-cols-3 lg:grid-cols-5">
          <DetailItem label={t('issues.createdBy')} value={issue.createdByUserName} />
          <DetailItem
            label={t('issues.assignedTo')}
            value={issue.assignedToUserName || t('issues.unassigned')}
          />
          <DetailItem
            label={t('issues.linkedTask')}
            value={
              issue.taskId ? (
                <Link
                  to={paths.task(issue.taskId)}
                  className="inline-flex items-center gap-1.5 text-primary hover:underline"
                  dir="auto"
                >
                  <ListChecks aria-hidden="true" className="size-4 shrink-0" />
                  {issue.taskTitle || t('issues.openTask')}
                </Link>
              ) : (
                <span className="text-muted-foreground">{t('issues.noTask')}</span>
              )
            }
          />
          <DetailItem
            label={t('issues.type')}
            value={issueTypeLabel(t, issue.type, issue.typeLabel)}
          />
          <DetailItem
            label={t('issues.escalation.label')}
            value={<EscalationBadge issue={issue} />}
          />
        </dl>
      </section>

      <div className="grid items-start gap-5 lg:grid-cols-[1.4fr_1fr]">
        <div className="space-y-5">
          <section className="rounded-2xl border border-border bg-card p-5 shadow-sm sm:p-6">
            <h2 className="flex items-center gap-2 font-semibold text-foreground">
              <FileText aria-hidden="true" className="size-4 text-muted-foreground" />
              {t('issues.description')}
            </h2>
            {issue.description ? (
              <p className="mt-4 whitespace-pre-line leading-7 text-foreground/85" dir="auto">
                {issue.description}
              </p>
            ) : (
              <p className="mt-4 text-sm text-muted-foreground">{t('issues.noDescription')}</p>
            )}
          </section>

          <IssueResolutionCard issue={issue} canWork={canWork} />
        </div>

        <div className="space-y-5">
          <IssueStatusCard issue={issue} canWork={canWork} />
          <IssueEscalationCard issue={issue} canWork={canWork} />
        </div>
      </div>

      <BackLink />
    </section>
  )
}

function DetailItem({ label, value }: { label: string; value?: ReactNode }) {
  const empty =
    value === undefined || value === null || (typeof value === 'string' && !value.trim())
  return (
    <div className="min-w-0 space-y-1">
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="text-sm font-medium text-foreground" dir="auto">
        {empty ? '—' : value}
      </dd>
    </div>
  )
}

function BackLink() {
  const { t } = useTranslation()
  return (
    <Link
      to={paths.issues}
      className="inline-flex items-center gap-2 text-sm font-medium text-primary hover:underline"
    >
      <ArrowRight aria-hidden="true" className="size-4" />
      {t('issues.backToList')}
    </Link>
  )
}
