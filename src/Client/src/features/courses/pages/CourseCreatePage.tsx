import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { PageHeader } from '@/components/common/PageHeader'
import { ErrorState } from '@/components/common/ErrorState'
import { paths } from '@/app/router/paths'
import { describeApiError } from '@/api/errors'
import { useCourseLookups } from '@/features/lookups'
import { useCreateCourse } from '../api/courses.queries'
import { CourseForm, CourseFormSkeleton } from '../components/CourseForm'
import { toCourseRequest } from '../lib/formMapping'
import { emptyCourseFormValues, type CourseFormValues } from '../schemas/course.schema'

// POST /api/courses: مدير الإدارة أو مدير المبيعات
export function CourseCreatePage() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const lookupsQuery = useCourseLookups()
  const createMutation = useCreateCourse()
  const [errorMessage, setErrorMessage] = useState('')

  const campaigns = useMemo(
    () => lookupsQuery.data?.campaigns ?? [],
    [lookupsQuery.data?.campaigns],
  )
  const tracks = useMemo(() => lookupsQuery.data?.tracks ?? [], [lookupsQuery.data?.tracks])

  const header = (
    <PageHeader
      backTo={paths.courses}
      breadcrumb={t('courses.breadcrumb')}
      title={t('courses.createTitle')}
      description={t('courses.createSubtitle')}
    />
  )

  if (lookupsQuery.isLoading) {
    return (
      <section className="space-y-5">
        {header}
        <CourseFormSkeleton />
      </section>
    )
  }

  if (lookupsQuery.isError) {
    return (
      <section className="space-y-5">
        {header}
        <div className="rounded-2xl border border-slate-200 bg-white">
          <ErrorState error={lookupsQuery.error} onRetry={() => void lookupsQuery.refetch()} />
        </div>
      </section>
    )
  }

  const submit = (values: CourseFormValues) => {
    setErrorMessage('')
    createMutation.mutate(toCourseRequest(values), {
      onSuccess: (courseId) => {
        toast.success(t('courses.createSuccess'))
        navigate(courseId ? paths.course(courseId) : paths.courses)
      },
      onError: (error) => {
        setErrorMessage(describeApiError(error, t, 'courses.createFailed'))
        toast.error(t('courses.createFailed'))
      },
    })
  }

  return (
    <section className="space-y-5">
      {header}
      <CourseForm
        defaultValues={emptyCourseFormValues}
        campaigns={campaigns}
        tracks={tracks}
        isPending={createMutation.isPending}
        errorMessage={errorMessage}
        submitLabel={t('courses.create')}
        onSubmit={submit}
        onCancel={() => navigate(paths.courses)}
      />
    </section>
  )
}
