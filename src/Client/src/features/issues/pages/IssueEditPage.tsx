import { useMemo, useState } from 'react'
import { Navigate, useNavigate, useParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { PageHeader } from '@/components/common/PageHeader'
import { ErrorState } from '@/components/common/ErrorState'
import { paths } from '@/app/router/paths'
import { describeApiError } from '@/api/errors'
import { useAccess } from '@/permissions/useAccess'
import { useAuthStore } from '@/stores/auth.store'
import { useIssue, useUpdateIssue } from '../api/issues.queries'
import { IssueForm, IssueFormSkeleton } from '../components/IssueForm'
import { issuePermissions } from '../lib/issueAccess'
import { issueTypeLabel } from '../lib/labels'
import { toUpdateIssueRequest, type IssueEditValues } from '../schemas/issue.schema'

// PUT /api/issues/{id}: العنوان والوصف فقط (المنشئ أو مدير خدمة العملاء أو الإدارة).
// النوع ثابت بعد الإنشاء؛ الحالة والتصعيد وملاحظة الحل تُعدّل من صفحة التفاصيل.
export function IssueEditPage() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const { issueId = '' } = useParams<{ issueId: string }>()
  const access = useAccess()
  const userId = useAuthStore((state) => state.user?.id)
  const issueQuery = useIssue(issueId)
  const updateMutation = useUpdateIssue(issueId)
  const [errorMessage, setErrorMessage] = useState('')

  const issue = issueQuery.data
  const defaultValues = useMemo<IssueEditValues>(
    () => ({ title: issue?.title ?? '', description: issue?.description ?? '' }),
    [issue?.title, issue?.description],
  )

  const header = (
    <PageHeader
      backTo={issueId ? paths.issue(issueId) : paths.issues}
      breadcrumb={t('issues.breadcrumb')}
      title={t('issues.editTitle')}
      description={issue?.title || t('issues.editSubtitle')}
    />
  )

  if (issueQuery.isLoading) {
    return (
      <section className="space-y-5">
        {header}
        <IssueFormSkeleton />
      </section>
    )
  }

  if (!issueId || issueQuery.isError || !issue) {
    return (
      <section className="space-y-5">
        {header}
        <div className="rounded-2xl border border-border bg-card">
          <ErrorState
            error={issueQuery.error ?? { status: 404, message: t('issues.notFound') }}
            onRetry={issueId ? () => void issueQuery.refetch() : undefined}
          />
        </div>
      </section>
    )
  }

  // من لا يملك التعديل (ليس المنشئ ولا مديراً) يعود للتفاصيل بدل فورم يرفضه الباك
  if (!issuePermissions(access, userId, issue).canEdit) {
    return <Navigate to={paths.issue(issueId)} replace />
  }

  const submit = (values: IssueEditValues) => {
    setErrorMessage('')
    updateMutation.mutate(toUpdateIssueRequest(values), {
      onSuccess: () => {
        toast.success(t('issues.updateSuccess'))
        navigate(paths.issue(issueId))
      },
      onError: (error) => {
        setErrorMessage(describeApiError(error, t, 'issues.updateFailed'))
        toast.error(t('issues.updateFailed'))
      },
    })
  }

  return (
    <section className="space-y-5">
      {header}
      <IssueForm
        defaultValues={defaultValues}
        typeLabel={issueTypeLabel(t, issue.type, issue.typeLabel)}
        isPending={updateMutation.isPending}
        errorMessage={errorMessage}
        onSubmit={submit}
        onCancel={() => navigate(paths.issue(issueId))}
      />
    </section>
  )
}
