import { useMemo, useState, type ReactNode } from 'react'
import { Controller, useForm, useWatch } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { AlertCircle, ArrowRight, Users, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select, type SelectOption } from '@/components/ui/select'
import { PageHeader } from '@/components/common/PageHeader'
import { paths } from '@/app/router/paths'
import { describeApiError, toApiError } from '@/api/errors'
import { useAccess } from '@/permissions/useAccess'
import { useAuthStore } from '@/stores/auth.store'
import { useActiveTasks, useLookups, useManagedUsers } from '@/features/lookups'
import { useCreateTask } from '../api/tasks.queries'
import { TASK_STATUSES } from '../taskEnums'
import { TASK_DESCRIPTION_MAX, TASK_TITLE_MAX } from '../schemas/task.schema'
import { creatableTaskTypes, OPERATIONAL_TYPES, type CreatableTaskType } from '../lib/taskTypes'
import { inputToApiDate, parseApiDate } from '../lib/dates'
import type { TaskStatusValue } from '../types'

/** العملاء الممرّرون من صفحة العملاء (navigate state) لإنشاء مهام فرعية لهم */
export interface SelectedCustomer {
  id: string
  name: string
  students: { id: string; name: string }[]
}

export interface TaskCreateState {
  customers?: SelectedCustomer[]
}

const STATUS_VALUES = ['Pending', 'InProgress', 'Completed', 'Cancelled', 'OnHold'] as const
const TYPE_VALUES = [
  'Normal',
  'Issue',
  'Campaign',
  'Contact',
  'FollowUp',
  'Confirmation',
  'Placement',
] as const

const dateTimeField = z
  .string()
  .min(1, 'validation.required')
  .refine((value) => parseApiDate(value) !== undefined, 'validation.invalidDate')

// نفس قواعد CreateTaskCommandValidator في الباك
const createSchema = z
  .object({
    title: z.string().trim().min(1, 'validation.required').max(TASK_TITLE_MAX, 'validation.maxLength'),
    description: z.string().trim().max(TASK_DESCRIPTION_MAX, 'validation.maxLength'),
    type: z.enum(TYPE_VALUES, { message: 'validation.required' }),
    status: z.enum(STATUS_VALUES, { message: 'validation.required' }),
    startTime: dateTimeField,
    endTime: dateTimeField,
    assignedToUserId: z.string().min(1, 'validation.required'),
    campaignId: z.string(),
    issueId: z.string(),
    parentTaskId: z.string(),
  })
  .refine(
    (values) => {
      // الباك يقارن التاريخ فقط (أعمدة date)
      const start = parseApiDate(values.startTime)
      const end = parseApiDate(values.endTime)
      return !start || !end || end.toDateString() === start.toDateString() || end > start
    },
    { path: ['endTime'], message: 'validation.endBeforeStart' },
  )
  .refine((values) => values.type !== 'Campaign' || values.campaignId, {
    path: ['campaignId'],
    message: 'validation.required',
  })
  .refine((values) => values.type !== 'Issue' || values.issueId, {
    path: ['issueId'],
    message: 'validation.required',
  })
  .refine(
    (values) =>
      !OPERATIONAL_TYPES.includes(values.type as CreatableTaskType) || values.parentTaskId,
    { path: ['parentTaskId'], message: 'validation.required' },
  )

type CreateValues = z.infer<typeof createSchema>

export function TaskCreatePage() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const location = useLocation()
  const access = useAccess()
  const sessionUser = useAuthStore((state) => state.user)
  const createMutation = useCreateTask()
  const [errorMessage, setErrorMessage] = useState('')

  // العملاء القادمون من صفحة العملاء؛ الباك يشترط طالباً واحداً على الأقل لكل عميل
  const passed = (location.state as TaskCreateState | null)?.customers ?? []
  const [customers, setCustomers] = useState<SelectedCustomer[]>(() =>
    passed.filter((customer) => customer.students.length > 0),
  )
  const skippedCount = passed.length - passed.filter((c) => c.students.length > 0).length
  const withCustomers = passed.length > 0

  // مع العملاء: الأنواع التشغيلية فقط (تثبيت/تسكين/تواصل/متابعة) لأنها وحدها تقبل مهاماً فرعية
  const allowedTypes = useMemo(() => {
    const types = creatableTaskTypes(access)
    return withCustomers ? types.filter((type) => OPERATIONAL_TYPES.includes(type)) : types
  }, [access, withCustomers])

  const defaultType: CreatableTaskType =
    withCustomers && allowedTypes.includes('Confirmation')
      ? 'Confirmation'
      : (allowedTypes[0] ?? 'Normal')

  const {
    register,
    handleSubmit,
    control,
    formState: { errors },
  } = useForm<CreateValues>({
    resolver: zodResolver(createSchema),
    defaultValues: {
      title: '',
      description: '',
      type: defaultType,
      status: 'Pending',
      startTime: '',
      endTime: '',
      assignedToUserId: sessionUser?.id ?? '',
      campaignId: '',
      issueId: '',
      parentTaskId: '',
    },
  })
  const type = useWatch({ control, name: 'type' })
  const needsParent = OPERATIONAL_TYPES.includes(type as CreatableTaskType)

  const managedUsersQuery = useManagedUsers(sessionUser?.id, access.isManager)
  const lookupsQuery = useLookups(['Campaigns', 'Issues'], type === 'Campaign' || type === 'Issue')
  const parentTasksQuery = useActiveTasks('Campaign', needsParent)

  const assigneeOptions = useMemo<SelectOption[]>(() => {
    const options = new Map<string, SelectOption>()
    const add = (id: string | undefined, name: string | undefined) => {
      if (id && !options.has(id.toLowerCase())) options.set(id.toLowerCase(), { value: id, label: name || '—' })
    }
    add(sessionUser?.id, sessionUser?.fullName)
    for (const user of managedUsersQuery.data ?? []) add(String(user.id), user.name)
    return [...options.values()]
  }, [sessionUser, managedUsersQuery.data])

  const toOptions = (items: { id: string | number; name: string }[] | null | undefined, placeholder: string) => [
    { value: '', label: placeholder, disabled: true },
    ...(items ?? []).map((item) => ({ value: String(item.id), label: item.name })),
  ]

  const message = (key?: string, max?: number) => (key ? t(key, max ? { max } : undefined) : undefined)

  if (allowedTypes.length === 0) {
    return (
      <section className="space-y-5">
        <PageHeader breadcrumb={t('tasks.createBreadcrumb')} title={t('tasks.createTitle')} />
        <Notice>{withCustomers ? t('tasks.createCustomersForbidden') : t('tasks.createForbidden')}</Notice>
        <BackLink />
      </section>
    )
  }

  const submit = (values: CreateValues) => {
    setErrorMessage('')
    if (withCustomers && customers.length === 0) {
      setErrorMessage(t('tasks.createNoCustomers'))
      return
    }
    createMutation.mutate(
      {
        title: values.title,
        description: values.description || undefined,
        type: values.type,
        taskStatus: values.status as TaskStatusValue,
        startTime: inputToApiDate(values.startTime),
        endTime: inputToApiDate(values.endTime),
        assignedToUserId: values.assignedToUserId,
        campaignId: values.type === 'Campaign' ? values.campaignId : undefined,
        issueId: values.type === 'Issue' ? values.issueId : undefined,
        parentTaskId: needsParent ? values.parentTaskId : undefined,
        subTasks:
          needsParent && customers.length > 0
            ? customers.map((customer) => ({
                contactId: customer.id,
                studentIds: customer.students.map((student) => student.id),
              }))
            : undefined,
      },
      {
        onSuccess: (taskId) => {
          toast.success(t('tasks.createSuccess'))
          navigate(taskId ? paths.task(taskId) : paths.tasks)
        },
        onError: (error) => {
          setErrorMessage(describeApiError(error, t, 'tasks.createFailed'))
          toast.error(t('tasks.createFailed'))
        },
      },
    )
  }

  const parentForbidden =
    needsParent && parentTasksQuery.isError && toApiError(parentTasksQuery.error).status === 403

  return (
    <section className="space-y-5">
      <PageHeader
        breadcrumb={t('tasks.createBreadcrumb')}
        title={t('tasks.createTitle')}
        description={withCustomers ? t('tasks.createFromCustomers') : t('tasks.createSubtitle')}
      />

      <form
        onSubmit={handleSubmit(submit)}
        noValidate
        className="space-y-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7"
      >
        {errorMessage && (
          <div
            role="alert"
            className="flex items-start gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
          >
            <AlertCircle aria-hidden="true" className="mt-0.5 size-[18px] shrink-0" />
            <p className="leading-6">{errorMessage}</p>
          </div>
        )}

        <div className="grid gap-5 sm:grid-cols-2">
          <Field label={t('tasks.taskTitle')} htmlFor="title" error={message(errors.title?.message, TASK_TITLE_MAX)}>
            <Input id="title" dir="auto" maxLength={TASK_TITLE_MAX} {...register('title')} />
          </Field>

          <Field label={t('tasks.typeLabel')} htmlFor="type" error={message(errors.type?.message)}>
            <Controller
              name="type"
              control={control}
              render={({ field }) => (
                <Select
                  id="type"
                  ref={field.ref}
                  value={field.value}
                  onValueChange={field.onChange}
                  options={allowedTypes.map((value) => ({ value, label: t(`tasks.type.${value}`) }))}
                />
              )}
            />
          </Field>

          {type === 'Campaign' && (
            <Field label={t('tasks.campaign')} htmlFor="campaignId" error={message(errors.campaignId?.message)} hint={t('tasks.campaignHint')}>
              <Controller
                name="campaignId"
                control={control}
                render={({ field }) => (
                  <Select
                    id="campaignId"
                    ref={field.ref}
                    value={field.value}
                    onValueChange={field.onChange}
                    disabled={lookupsQuery.isLoading}
                    options={toOptions(lookupsQuery.data?.campaigns, t('tasks.chooseCampaign'))}
                  />
                )}
              />
            </Field>
          )}

          {type === 'Issue' && (
            <Field label={t('tasks.issue')} htmlFor="issueId" error={message(errors.issueId?.message)}>
              <Controller
                name="issueId"
                control={control}
                render={({ field }) => (
                  <Select
                    id="issueId"
                    ref={field.ref}
                    value={field.value}
                    onValueChange={field.onChange}
                    disabled={lookupsQuery.isLoading}
                    options={toOptions(lookupsQuery.data?.issues, t('tasks.chooseIssue'))}
                  />
                )}
              />
            </Field>
          )}

          {needsParent && (
            <Field
              label={t('tasks.parentCampaignTask')}
              htmlFor="parentTaskId"
              error={
                parentForbidden
                  ? t('tasks.parentForbidden')
                  : message(errors.parentTaskId?.message)
              }
              hint={t('tasks.parentHint')}
            >
              <Controller
                name="parentTaskId"
                control={control}
                render={({ field }) => (
                  <Select
                    id="parentTaskId"
                    ref={field.ref}
                    value={field.value}
                    onValueChange={field.onChange}
                    disabled={parentTasksQuery.isLoading || parentForbidden}
                    options={toOptions(parentTasksQuery.data, t('tasks.chooseParent'))}
                  />
                )}
              />
            </Field>
          )}

          <Field label={t('tasks.statusLabel')} htmlFor="status" error={message(errors.status?.message)}>
            <Controller
              name="status"
              control={control}
              render={({ field }) => (
                <Select
                  id="status"
                  ref={field.ref}
                  value={field.value}
                  onValueChange={field.onChange}
                  options={TASK_STATUSES.map((status) => ({
                    value: status.value,
                    label: t(`tasks.status.${status.value}`),
                  }))}
                />
              )}
            />
          </Field>

          <Field
            label={t('tasks.assignee')}
            htmlFor="assignedToUserId"
            error={message(errors.assignedToUserId?.message)}
            hint={t('tasks.assigneeHint')}
          >
            <Controller
              name="assignedToUserId"
              control={control}
              render={({ field }) => (
                <Select
                  id="assignedToUserId"
                  ref={field.ref}
                  value={field.value}
                  onValueChange={field.onChange}
                  options={assigneeOptions}
                  disabled={assigneeOptions.length <= 1}
                />
              )}
            />
          </Field>

          <Field label={t('tasks.startTime')} htmlFor="startTime" error={message(errors.startTime?.message)}>
            <Input id="startTime" type="datetime-local" {...register('startTime')} />
          </Field>

          <Field label={t('tasks.endTime')} htmlFor="endTime" error={message(errors.endTime?.message)}>
            <Input id="endTime" type="datetime-local" {...register('endTime')} />
          </Field>
        </div>

        <Field
          label={t('tasks.description')}
          htmlFor="description"
          error={message(errors.description?.message, TASK_DESCRIPTION_MAX)}
          hint={t('tasks.descriptionHint', { max: TASK_DESCRIPTION_MAX })}
        >
          <textarea
            id="description"
            dir="auto"
            rows={3}
            maxLength={TASK_DESCRIPTION_MAX}
            className="w-full rounded-lg border border-input bg-transparent px-3 py-2 text-sm leading-7 outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
            {...register('description')}
          />
        </Field>

        {withCustomers && (
          <section aria-label={t('tasks.selectedCustomers')} className="space-y-2">
            <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-800">
              <Users aria-hidden="true" className="size-4" />
              {t('tasks.selectedCustomersCount', { count: customers.length })}
            </h2>
            <p className="text-xs text-slate-500">{t('tasks.selectedCustomersHint')}</p>
            {skippedCount > 0 && (
              <p className="text-xs text-amber-700">{t('tasks.customersSkipped', { count: skippedCount })}</p>
            )}
            <ul className="grid gap-2 sm:grid-cols-2">
              {customers.map((customer) => (
                <li
                  key={customer.id}
                  className="flex items-start justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50/60 px-3 py-2 text-sm"
                >
                  <div className="min-w-0">
                    <p className="font-medium text-slate-800" dir="auto">
                      {customer.name}
                    </p>
                    <p className="text-xs text-slate-500" dir="auto">
                      {customer.students.map((student) => student.name).join('، ')}
                    </p>
                  </div>
                  <button
                    type="button"
                    aria-label={t('tasks.removeCustomer', { name: customer.name })}
                    onClick={() => setCustomers((list) => list.filter((item) => item.id !== customer.id))}
                    className="rounded-md p-1 text-slate-400 hover:bg-slate-200 hover:text-slate-700"
                  >
                    <X aria-hidden="true" className="size-4" />
                  </button>
                </li>
              ))}
            </ul>
          </section>
        )}

        <div className="flex flex-wrap gap-2 border-t border-slate-100 pt-5">
          <Button type="submit" disabled={createMutation.isPending}>
            {createMutation.isPending ? t('tasks.saving') : t('tasks.create')}
          </Button>
          <Button type="button" variant="outline" onClick={() => navigate(-1)} disabled={createMutation.isPending}>
            {t('actions.cancel')}
          </Button>
        </div>
      </form>
    </section>
  )
}

function Field({
  label,
  htmlFor,
  error,
  hint,
  children,
}: {
  label: string
  htmlFor: string
  error?: string
  hint?: string
  children: ReactNode
}) {
  return (
    <div className="space-y-1.5">
      <label htmlFor={htmlFor} className="text-sm font-medium text-slate-700">
        {label}
      </label>
      {children}
      {error ? (
        <p role="alert" className="text-xs text-destructive">
          {error}
        </p>
      ) : hint ? (
        <p className="text-xs leading-5 text-slate-500">{hint}</p>
      ) : null}
    </div>
  )
}

function Notice({ children }: { children: ReactNode }) {
  return (
    <div className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
      <AlertCircle aria-hidden="true" className="mt-0.5 size-[18px] shrink-0" />
      <p className="leading-6">{children}</p>
    </div>
  )
}

function BackLink() {
  const { t } = useTranslation()
  return (
    <Link to={paths.tasks} className="inline-flex items-center gap-2 text-sm font-medium text-primary hover:underline">
      <ArrowRight aria-hidden="true" className="size-4" />
      {t('tasks.backToList')}
    </Link>
  )
}
