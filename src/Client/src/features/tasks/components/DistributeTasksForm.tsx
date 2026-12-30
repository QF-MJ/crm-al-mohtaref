import { useMemo, useState, type ReactNode } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { AlertCircle, ArrowRight, CalendarPlus, Shuffle, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select } from '@/components/ui/select'
import { PageHeader } from '@/components/common/PageHeader'
import { paths } from '@/app/router/paths'
import { describeApiError } from '@/api/errors'
import { useAccess } from '@/permissions/useAccess'
import { useAuthStore } from '@/stores/auth.store'
import { useManagedUsers } from '@/features/lookups'
import type {
  ContactStatusValue,
  LeadStatusValue,
  PaymentStatusValue,
} from '@/lib/customerStatuses'
import { useDistributeContacts } from '../api/tasks.queries'
import {
  canCreateCustomerTasks,
  customerTaskTypesFor,
  type CustomerTaskType,
} from '../lib/taskTypes'
import { TASK_DESCRIPTION_MAX, TASK_TITLE_MAX } from '../schemas/task.schema'
import { inputToApiDate, parseApiDate } from '../lib/dates'
import type { DistributeContactsResult } from '../types'
import { DistributeResultDialog } from './DistributeResultDialog'

/** الفلاتر المطبقة في صفحة العملاء، تُمرَّر كما هي إلى طلب التوزيع */
export interface DistributeState {
  campaign: { id: string; name: string }
  filters: {
    trackId?: string
    trackName?: string
    leadStatus?: LeadStatusValue
    contactStatus?: ContactStatusValue
    paymentStatus?: PaymentStatusValue
    tagIds?: string[]
    tagNames?: string[]
  }
}

interface SlotDraft {
  key: number
  startTime: string
  endTime: string
}

/**
 * وضع التوزيع التلقائي (/tasks/new?mode=auto-distribute):
 * POST /api/tasks/distribute يوزع كل العملاء المطابقين للفلاتر على الموظفين والفترات.
 * قواعد الحقول من DistributeContactsCommandValidator.
 */
export function DistributeTasksForm() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const location = useLocation()
  const access = useAccess()
  const sessionUser = useAuthStore((state) => state.user)
  const state = location.state as DistributeState | null
  const allowed = canCreateCustomerTasks(access)

  const types = useMemo<CustomerTaskType[]>(
    () =>
      customerTaskTypesFor({
        contactStatus: state?.filters.contactStatus,
        paymentStatus: state?.filters.paymentStatus,
      }),
    [state],
  )

  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [type, setType] = useState<CustomerTaskType | ''>(types[0] ?? '')
  const [contactsPerTask, setContactsPerTask] = useState('10')
  const [assignees, setAssignees] = useState<string[]>([])
  const [slots, setSlots] = useState<SlotDraft[]>([{ key: 1, startTime: '', endTime: '' }])
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [errorMessage, setErrorMessage] = useState('')
  const [result, setResult] = useState<DistributeContactsResult | null>(null)
  const mutation = useDistributeContacts()

  const usersQuery = useManagedUsers(sessionUser?.id, allowed)
  const userOptions = useMemo(() => {
    const map = new Map<string, string>()
    for (const user of usersQuery.data ?? []) map.set(String(user.id).toLowerCase(), user.name)
    return [...map.entries()].map(([id, name]) => ({ id, name }))
  }, [usersQuery.data])

  const blockedReason = !allowed
    ? t('tasks.distribute.forbidden')
    : !state?.campaign
      ? t('tasks.distribute.needsCampaign')
      : types.length === 0
        ? t('tasks.createNeedsStatus')
        : ''

  if (blockedReason) {
    return (
      <section className="space-y-5">
        <PageHeader
          backTo={paths.clients}
          breadcrumb={t('tasks.createBreadcrumb')}
          title={t('tasks.distribute.title')}
        />
        <Notice>{blockedReason}</Notice>
        <Link
          to={paths.clients}
          className="inline-flex items-center gap-2 text-sm font-medium text-primary hover:underline"
        >
          <ArrowRight aria-hidden="true" className="size-4" />
          {t('tasks.backToCustomers')}
        </Link>
      </section>
    )
  }

  const { campaign, filters } = state!

  const validate = () => {
    const next: Record<string, string> = {}
    if (!title.trim()) next.title = t('validation.required')
    if (!type) next.type = t('validation.required')
    const perTask = Number(contactsPerTask)
    if (!Number.isInteger(perTask) || perTask <= 0)
      next.contactsPerTask = t('tasks.distribute.perTaskInvalid')
    if (assignees.length === 0) next.assignees = t('tasks.distribute.assigneesRequired')
    slots.forEach((slot) => {
      const start = parseApiDate(slot.startTime)
      const end = parseApiDate(slot.endTime)
      if (!start || !end) next[`slot-${slot.key}`] = t('validation.required')
      else if (end.toDateString() !== start.toDateString() && end < start)
        next[`slot-${slot.key}`] = t('validation.endBeforeStart')
    })
    setErrors(next)
    return Object.keys(next).length === 0
  }

  const submit = (event: React.FormEvent) => {
    event.preventDefault()
    setErrorMessage('')
    if (!validate() || !type) return
    mutation.mutate(
      {
        title: title.trim(),
        description: description.trim() || undefined,
        type,
        contactsPerTask: Number(contactsPerTask),
        assignedToUserIds: assignees,
        timeSlots: slots.map((slot) => ({
          startTime: inputToApiDate(slot.startTime),
          endTime: inputToApiDate(slot.endTime),
        })),
        campaignId: campaign.id,
        trackId: filters.trackId,
        leadStatus: filters.leadStatus,
        contactStatus: filters.contactStatus,
        paymentStatus: filters.paymentStatus,
        tagIds: filters.tagIds?.length ? filters.tagIds : undefined,
      },
      {
        onSuccess: setResult,
        onError: (error) => setErrorMessage(describeApiError(error, t, 'tasks.distribute.failed')),
      },
    )
  }

  const toggleAssignee = (id: string) =>
    setAssignees((current) =>
      current.includes(id) ? current.filter((item) => item !== id) : [...current, id],
    )

  const updateSlot = (key: number, patch: Partial<SlotDraft>) =>
    setSlots((current) => current.map((slot) => (slot.key === key ? { ...slot, ...patch } : slot)))

  const filterChips = [
    { label: t('contacts.campaign'), value: campaign.name },
    filters.trackName && { label: t('contacts.track'), value: filters.trackName },
    filters.leadStatus && {
      label: t('contacts.leadStatus'),
      value: t(`customerStatus.lead.${filters.leadStatus}`),
    },
    filters.contactStatus && {
      label: t('contacts.contactStatus'),
      value: t(`customerStatus.contact.${filters.contactStatus}`),
    },
    filters.paymentStatus && {
      label: t('contacts.paymentStatus'),
      value: t(`customerStatus.payment.${filters.paymentStatus}`),
    },
    filters.tagNames?.length && { label: t('contacts.tags'), value: filters.tagNames.join('، ') },
  ].filter(Boolean) as { label: string; value: string }[]

  return (
    <section className="space-y-5">
      <PageHeader
        backTo={paths.clients}
        breadcrumb={t('tasks.createBreadcrumb')}
        title={t('tasks.distribute.title')}
        description={t('tasks.distribute.subtitle')}
      />

      <form
        onSubmit={submit}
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

        <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3">
          <p className="text-xs font-semibold text-slate-600">
            {t('tasks.distribute.filtersTitle')}
          </p>
          <ul className="mt-2 flex flex-wrap gap-2">
            {filterChips.map((chip) => (
              <li
                key={chip.label}
                className="rounded-md border border-slate-200 bg-white px-2 py-1 text-xs text-slate-700"
              >
                <span className="text-slate-500">{chip.label}: </span>
                <span dir="auto">{chip.value}</span>
              </li>
            ))}
          </ul>
          <p className="mt-2 text-xs text-slate-500">{t('tasks.distribute.filtersHint')}</p>
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          <Field label={t('tasks.taskTitle')} htmlFor="title" error={errors.title}>
            <Input
              id="title"
              dir="auto"
              maxLength={TASK_TITLE_MAX}
              value={title}
              onChange={(event) => setTitle(event.target.value)}
            />
          </Field>

          <Field
            label={t('tasks.typeLabel')}
            htmlFor="type"
            error={errors.type}
            hint={t('tasks.customerTypeHint')}
          >
            <Select
              id="type"
              value={type}
              onValueChange={(value) => setType(value as CustomerTaskType)}
              options={types.map((value) => ({ value, label: t(`tasks.type.${value}`) }))}
            />
          </Field>

          <Field
            label={t('tasks.distribute.perTask')}
            htmlFor="contactsPerTask"
            error={errors.contactsPerTask}
            hint={t('tasks.distribute.perTaskHint')}
          >
            <Input
              id="contactsPerTask"
              type="number"
              min={1}
              step={1}
              value={contactsPerTask}
              onChange={(event) => setContactsPerTask(event.target.value)}
            />
          </Field>
        </div>

        <Field
          label={t('tasks.description')}
          htmlFor="description"
          hint={t('tasks.descriptionHint', { max: TASK_DESCRIPTION_MAX })}
        >
          <textarea
            id="description"
            dir="auto"
            rows={2}
            maxLength={TASK_DESCRIPTION_MAX}
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            className="w-full rounded-lg border border-input bg-transparent px-3 py-2 text-sm leading-7 outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
          />
        </Field>

        <fieldset className="space-y-2">
          <legend className="text-sm font-medium text-slate-700">
            {t('tasks.distribute.assignees', { count: assignees.length })}
          </legend>
          {usersQuery.isLoading ? (
            <p className="text-xs text-slate-500">{t('tasks.distribute.loadingUsers')}</p>
          ) : userOptions.length === 0 ? (
            <p className="text-xs text-amber-700">{t('tasks.distribute.noUsers')}</p>
          ) : (
            <ul id="assignees" className="grid max-h-56 gap-1.5 overflow-y-auto sm:grid-cols-3">
              {userOptions.map((user) => (
                <li key={user.id}>
                  <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm hover:bg-slate-50">
                    <input
                      type="checkbox"
                      value={user.id}
                      checked={assignees.includes(user.id)}
                      onChange={() => toggleAssignee(user.id)}
                      className="size-4 accent-teal-700"
                    />
                    <span dir="auto">{user.name}</span>
                  </label>
                </li>
              ))}
            </ul>
          )}
          {errors.assignees && (
            <p role="alert" className="text-xs text-destructive">
              {errors.assignees}
            </p>
          )}
        </fieldset>

        <fieldset className="space-y-2">
          <legend className="text-sm font-medium text-slate-700">
            {t('tasks.distribute.slots')}
          </legend>
          <p className="text-xs text-slate-500">{t('tasks.distribute.slotsHint')}</p>
          <ul className="space-y-2">
            {slots.map((slot, index) => (
              <li key={slot.key} className="rounded-xl border border-slate-200 p-3">
                <div className="flex flex-wrap items-end gap-3">
                  <span className="text-xs font-semibold text-slate-500">
                    {t('tasks.distribute.slotNumber', { number: index + 1 })}
                  </span>
                  <label className="flex-1 space-y-1 text-xs text-slate-600">
                    <span>{t('tasks.startTime')}</span>
                    <Input
                      type="datetime-local"
                      data-slot-start={slot.key}
                      value={slot.startTime}
                      onChange={(event) => updateSlot(slot.key, { startTime: event.target.value })}
                    />
                  </label>
                  <label className="flex-1 space-y-1 text-xs text-slate-600">
                    <span>{t('tasks.endTime')}</span>
                    <Input
                      type="datetime-local"
                      data-slot-end={slot.key}
                      value={slot.endTime}
                      onChange={(event) => updateSlot(slot.key, { endTime: event.target.value })}
                    />
                  </label>
                  {slots.length > 1 && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      aria-label={t('tasks.distribute.removeSlot', { number: index + 1 })}
                      onClick={() =>
                        setSlots((current) => current.filter((item) => item.key !== slot.key))
                      }
                    >
                      <Trash2 aria-hidden="true" />
                    </Button>
                  )}
                </div>
                {errors[`slot-${slot.key}`] && (
                  <p role="alert" className="mt-1 text-xs text-destructive">
                    {errors[`slot-${slot.key}`]}
                  </p>
                )}
              </li>
            ))}
          </ul>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() =>
              setSlots((current) => [
                ...current,
                {
                  key: Math.max(...current.map((slot) => slot.key)) + 1,
                  startTime: '',
                  endTime: '',
                },
              ])
            }
          >
            <CalendarPlus aria-hidden="true" />
            {t('tasks.distribute.addSlot')}
          </Button>
        </fieldset>

        <div className="flex flex-wrap gap-2 border-t border-slate-100 pt-5">
          <Button type="submit" disabled={mutation.isPending}>
            <Shuffle aria-hidden="true" />
            {mutation.isPending ? t('tasks.distribute.running') : t('tasks.distribute.submit')}
          </Button>
          <Button
            type="button"
            variant="outline"
            onClick={() => navigate(-1)}
            disabled={mutation.isPending}
          >
            {t('actions.cancel')}
          </Button>
        </div>
      </form>

      {result && (
        <DistributeResultDialog
          result={result}
          onViewTasks={() => navigate(paths.tasks)}
          onClose={() => setResult(null)}
        />
      )}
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
