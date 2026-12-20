import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { Headset } from 'lucide-react'
import { PageHeader } from '@/components/common/PageHeader'
import { paths } from '@/app/router/paths'
import { describeApiError } from '@/api/errors'
import { useCreateIssue } from '../api/issues.queries'
import { IssueForm } from '../components/IssueForm'
import { emptyIssueFormValues, toIssueRequest, type IssueFormValues } from '../schemas/issue.schema'

// شاشة 23 في التصميم (تسجيل مشكلة جديدة) → POST /api/issues.
// المشكلة تبدأ "مفتوحة" وبلا مسؤول؛ يُسند المسؤول لاحقاً بمهمة من نوع "مشكلة".
export function IssueCreatePage() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const createMutation = useCreateIssue()
  const [errorMessage, setErrorMessage] = useState('')

  const submit = (values: IssueFormValues) => {
    setErrorMessage('')
    createMutation.mutate(toIssueRequest(values), {
      onSuccess: (issueId) => {
        toast.success(t('issues.createSuccess'))
        navigate(issueId ? paths.issue(issueId) : paths.issues)
      },
      onError: (error) => {
        setErrorMessage(describeApiError(error, t, 'issues.createFailed'))
        toast.error(t('issues.createFailed'))
      },
    })
  }

  return (
    <section className="space-y-5">
      <PageHeader
        icon={Headset}
        backTo={paths.issues}
        breadcrumb={t('issues.createBreadcrumb')}
        title={t('issues.createTitle')}
        description={t('issues.createSubtitle')}
      />
      <IssueForm
        defaultValues={emptyIssueFormValues}
        isPending={createMutation.isPending}
        errorMessage={errorMessage}
        submitLabel={t('issues.createSubmit')}
        onSubmit={submit}
        onCancel={() => navigate(paths.issues)}
      />
    </section>
  )
}
