import { useMemo, useState } from 'react'
import { useForm, useWatch, type FieldErrors } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useTranslation } from 'react-i18next'
import { describeApiError } from '@/api/errors'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select } from '@/components/ui/select'
import type { UnifiedProfile } from '@/features/clients'
import type { LookupItem } from '@/features/lookups'
import { leadStatusFromName } from '@/lib/customerStatuses'
import { useCreateEnrollment } from '../api/enrollments.queries'
import { enrollmentSchema, type EnrollmentFormValues } from '../schemas/enrollment.schema'
import type { Course } from '../types'
import { CourseList } from './CourseList'
import { EnrollmentSummary } from './EnrollmentSummary'
import type { EnrollmentResult } from './EnrollmentSuccess'
import { StudentPicker } from './StudentPicker'

interface EnrollmentFormProps {
  studentId: string
  profile: UnifiedProfile
  campaigns: LookupItem[]
  onStudentChange: (studentId: string) => void
  onSuccess: (result: EnrollmentResult) => void
  onCancel: () => void
}

export function EnrollmentForm({
  studentId,
  profile,
  campaigns,
  onStudentChange,
  onSuccess,
  onCancel,
}: EnrollmentFormProps) {
  const { t } = useTranslation()
  const mutation = useCreateEnrollment()
  const [course, setCourse] = useState<Course>()

  const studentName = profile.student?.mainInfo?.fullName ?? ''
  const students = profile.contact?.students?.length
    ? profile.contact.students
    : [{ id: studentId, name: studentName }]

  // The profile returns campaign titles without ids, so match them by title
  const leadStatusByTitle = useMemo(
    () =>
      new Map(
        (profile.student?.campaignLeads ?? []).map((lead) => [lead.campaignTitle, lead.leadStatus]),
      ),
    [profile.student?.campaignLeads],
  )
  const ownCampaigns = campaigns.filter((item) => leadStatusByTitle.has(item.name.trim()))
  const otherCampaigns = campaigns.filter((item) => !leadStatusByTitle.has(item.name.trim()))
  const enrolledCourseIds = useMemo(
    () => new Set((profile.student?.enrollments ?? []).map((item) => item.courseId)),
    [profile.student?.enrollments],
  )

  const {
    register,
    handleSubmit,
    setValue,
    control,
    formState: { errors },
  } = useForm<EnrollmentFormValues>({
    resolver: zodResolver(enrollmentSchema),
    shouldFocusError: false,
    defaultValues: { campaignId: ownCampaigns[0]?.id ?? '', courseId: '', payment: '' },
  })
  const [campaignId, courseId, payment] = useWatch({
    control,
    name: ['campaignId', 'courseId', 'payment'],
  })

  const selectedCampaign = campaigns.find((item) => item.id === campaignId)
  const leadStatusName = selectedCampaign && leadStatusByTitle.get(selectedCampaign.name.trim())
  const leadStatusValue = leadStatusFromName(leadStatusName)
  const leadStatus = leadStatusValue ? t(`customerStatus.lead.${leadStatusValue}`) : leadStatusName
  const parsedPayment = enrollmentSchema.shape.payment.safeParse(payment)

  const changeCampaign = (id: string) => {
    if (id === campaignId) return
    mutation.reset()
    setCourse(undefined)
    setValue('courseId', '')
    setValue('campaignId', id, { shouldValidate: true })
  }

  const changeCourse = (next: Course) => {
    mutation.reset()
    setCourse(next)
    setValue('courseId', next.id, { shouldValidate: true })
  }

  const submit = (values: EnrollmentFormValues) => {
    if (!course) return
    const amount = Number(values.payment || 0)
    mutation.mutate(
      { courseId: values.courseId, studentId, payment: amount },
      { onSuccess: () => onSuccess({ studentId, studentName, course, payment: amount }) },
    )
  }

  // Campaign and course are custom controls, so focus the first invalid one here
  const focusFirstError = (invalid: FieldErrors<EnrollmentFormValues>) => {
    const selector = invalid.campaignId
      ? '#enrollment-campaign'
      : invalid.courseId
        ? 'input[name="enrollment-course"]:enabled'
        : '#enrollment-payment'
    document.querySelector<HTMLElement>(selector)?.focus()
  }

  return (
    <form
      noValidate
      onSubmit={handleSubmit(submit, focusFirstError)}
      className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_20rem]"
    >
      <div className="min-w-0 divide-y divide-border overflow-hidden rounded-xl border border-border bg-card">
        <StudentPicker
          students={students}
          value={studentId}
          disabled={mutation.isPending}
          onChange={onStudentChange}
        />

        <div className="space-y-2 p-5">
          <Label htmlFor="enrollment-campaign" className="block font-semibold">
            {t('enrollments.campaign')}
          </Label>
          <Select
            id="enrollment-campaign"
            className="sm:max-w-md"
            value={campaignId}
            onValueChange={changeCampaign}
            disabled={mutation.isPending}
            aria-invalid={Boolean(errors.campaignId)}
            options={[
              { value: '', label: t('enrollments.pickCampaign'), disabled: true },
              ...ownCampaigns.map((item) => ({
                value: item.id,
                label: t('enrollments.ownCampaign', { name: item.name }),
              })),
              ...otherCampaigns.map((item) => ({ value: item.id, label: item.name })),
            ]}
          />
          {errors.campaignId?.message ? (
            <p role="alert" className="text-sm text-destructive">
              {t(errors.campaignId.message)}
            </p>
          ) : (
            <p className="text-xs leading-5 text-muted-foreground">
              {leadStatus
                ? t('enrollments.leadStatus', { status: leadStatus })
                : t('enrollments.campaignHint')}
            </p>
          )}
        </div>

        <CourseList
          key={campaignId}
          campaignId={campaignId}
          value={courseId}
          enrolledCourseIds={enrolledCourseIds}
          error={campaignId ? errors.courseId?.message : undefined}
          disabled={mutation.isPending}
          onChange={changeCourse}
        />

        <div className="space-y-2 p-5">
          <Label htmlFor="enrollment-payment" className="block font-semibold">
            {t('enrollments.paidNow')}{' '}
            <span className="font-normal text-muted-foreground">{t('enrollments.optional')}</span>
          </Label>
          <Input
            id="enrollment-payment"
            inputMode="decimal"
            autoComplete="off"
            dir="ltr"
            placeholder="0"
            disabled={mutation.isPending}
            aria-invalid={Boolean(errors.payment)}
            aria-describedby="enrollment-payment-hint"
            className="block tabular-nums sm:max-w-48"
            {...register('payment')}
          />
          <p
            id="enrollment-payment-hint"
            role={errors.payment ? 'alert' : undefined}
            className={
              errors.payment
                ? 'text-sm text-destructive'
                : 'text-xs leading-5 text-muted-foreground'
            }
          >
            {t(errors.payment?.message ?? 'enrollments.paymentHint')}
          </p>
        </div>
      </div>

      <EnrollmentSummary
        studentName={studentName}
        guardianName={profile.contact?.mainInfo?.fullName ?? ''}
        course={course}
        payment={parsedPayment.success ? Number(parsedPayment.data || 0) : 0}
        errorMessage={mutation.isError ? describeApiError(mutation.error, t) : undefined}
        isPending={mutation.isPending}
        onCancel={onCancel}
      />
    </form>
  )
}
