import { useMemo, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { PageHeader } from '@/components/common/PageHeader'
import { ErrorState } from '@/components/common/ErrorState'
import { paths } from '@/app/router/paths'
import { describeApiError } from '@/api/errors'
import { useCourseLookups } from '@/features/lookups'
import { useCourse, useUpdateCourse } from '../api/courses.queries'
import { CourseForm, CourseFormSkeleton } from '../components/CourseForm'
import { toCourseFormValues, toCourseRequest } from '../lib/formMapping'
import type { CourseFormValues } from '../schemas/course.schema'

// PUT /api/courses/{id}: نفس الفورم، معبأ من GET /api/courses/{id}
export function CourseEditPage() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const { courseId = '' } = useParams<{ courseId: string }>()
  const courseQuery = useCourse(courseId)
  const lookupsQuery = useCourseLookups()
  const updateMutation = useUpdateCourse(courseId)
  const [errorMessage, setErrorMessage] = useState('')

  const campaigns = useMemo(
    () => lookupsQuery.data?.campaigns ?? [],
    [lookupsQuery.data?.campaigns],
  )
  const tracks = useMemo(() => lookupsQuery.data?.tracks ?? [], [lookupsQuery.data?.tracks])
  const defaultValues = useMemo(
    () => (courseQuery.data ? toCourseFormValues(courseQuery.data) : undefined),
    [courseQuery.data],
  )

  const header = (
    <PageHeader
      backTo={paths.course(courseId)}
      breadcrumb={t('courses.breadcrumb')}
      title={t('courses.editTitle')}
      description={courseQuery.data?.name || t('courses.editSubtitle')}
    />
  )

  if (courseQuery.isLoading || lookupsQuery.isLoading) {
    return (
      <section className="space-y-5">
        {header}
        <CourseFormSkeleton />
      </section>
    )
  }

  if (courseQuery.isError || lookupsQuery.isError || !defaultValues) {
    const error = courseQuery.error ?? lookupsQuery.error
    return (
      <section className="space-y-5">
        {header}
        <div className="rounded-2xl border border-slate-200 bg-white">
          <ErrorState
            error={error ?? { status: 404, message: t('courses.notFound') }}
            onRetry={() => {
              void courseQuery.refetch()
              void lookupsQuery.refetch()
            }}
          />
        </div>
      </section>
    )
  }

  const submit = (values: CourseFormValues) => {
    setErrorMessage('')
    updateMutation.mutate(toCourseRequest(values), {
      onSuccess: () => {
        toast.success(t('courses.updateSuccess'))
        navigate(paths.course(courseId))
      },
      onError: (error) => {
        setErrorMessage(describeApiError(error, t, 'courses.updateFailed'))
        toast.error(t('courses.updateFailed'))
      },
    })
  }

  return (
    <section className="space-y-5">
      {header}
      <CourseForm
        defaultValues={defaultValues}
        campaigns={campaigns}
        tracks={tracks}
        isPending={updateMutation.isPending}
        errorMessage={errorMessage}
        submitLabel={t('courses.saveChanges')}
        onSubmit={submit}
        onCancel={() => navigate(paths.course(courseId))}
      />
    </section>
  )
}
