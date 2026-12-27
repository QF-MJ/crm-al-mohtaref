import { useMemo } from 'react'
import { Controller, useForm, useWatch } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useTranslation } from 'react-i18next'
import { CalendarRange, FileText, Info, Users } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Select, type SelectOption } from '@/components/ui/select'
import { ContactPicker } from '@/features/clients'
import { useManagedUsers } from '@/features/lookups'
import { useAccess } from '@/permissions/useAccess'
import { useAuthStore } from '@/stores/auth.store'
import { Field, FormError } from './FormField'
import {
  emptyIssueCreateValues,
  ISSUE_TEXT_MAX,
  ISSUE_TITLE_MAX,
  issueCreateSchema,
  issueTypeNeedsCustomers,
  type IssueCreateValues,
} from '../schemas/issue.schema'
import { ISSUE_TYPES } from '../types'

/**
 * فورم تسجيل مشكلة (POST /api/issues). الباك ينشئ مع المشكلة مهمة من نوع "مشكلة":
 * لها مسؤول وموعد، ومهمة فرعية لكل عميل مختار (طالب واحد لكل عميل).
 */
export function IssueCreateForm({
  isPending,
  errorMessage,
  onSubmit,
  onCancel,
}: {
  isPending: boolean
  errorMessage?: string
  onSubmit: (values: IssueCreateValues) => void
  onCancel: () => void
}) {
  const { t } = useTranslation()
  const access = useAccess()
  const sessionUser = useAuthStore((state) => state.user)

  const defaultValues = useMemo(
    () => emptyIssueCreateValues(sessionUser?.id ?? ''),
    [sessionUser?.id],
  )
  const {
    register,
    handleSubmit,
    control,
    formState: { errors },
  } = useForm<IssueCreateValues>({
    resolver: zodResolver(issueCreateSchema),
    defaultValues,
    mode: 'onSubmit',
  })
  const issueType = useWatch({ control, name: 'issueType' })
  const needsCustomers = issueTypeNeedsCustomers(issueType)

  // CreateTaskCommandHandler.IsOwnerAsync: الموظف يسند لنفسه فقط، والمدير لنفسه أو لموظفي قسمه
  const managedUsersQuery = useManagedUsers(sessionUser?.id, access.isManager)
  const assigneeOptions = useMemo<SelectOption[]>(() => {
    const options = new Map<string, SelectOption>()
    const add = (id: string | undefined, name: string | undefined) => {
      if (id && !options.has(id.toLowerCase()))
        options.set(id.toLowerCase(), { value: id, label: name || '—' })
    }
    add(sessionUser?.id, sessionUser?.fullName)
    for (const user of managedUsersQuery.data ?? []) add(String(user.id), user.name)
    return [...options.values()]
  }, [sessionUser, managedUsersQuery.data])

  const typeOptions: SelectOption[] = [
    { value: '', label: t('issues.form.chooseType'), disabled: true },
    ...ISSUE_TYPES.map((value) => ({ value, label: t(`issues.types.${value}`) })),
  ]

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      noValidate
      className="grid items-start gap-5 lg:grid-cols-[1.25fr_1fr]"
    >
      <div className="space-y-5">
        <section className="space-y-5 rounded-2xl border border-border bg-card p-5 shadow-sm sm:p-7">
          <div>
            <h2 className="flex items-center gap-2 font-semibold text-foreground">
              <FileText aria-hidden="true" className="size-4 text-muted-foreground" />
              {t('issues.form.section')}
            </h2>
            <p className="mt-1 text-xs text-muted-foreground">{t('issues.form.sectionHint')}</p>
          </div>

          <FormError message={errorMessage} />

          <Field
            label={t('issues.issueTitle')}
            htmlFor="title"
            error={errors.title?.message}
            errorValues={{ max: ISSUE_TITLE_MAX }}
          >
            <Input
              id="title"
              dir="auto"
              maxLength={ISSUE_TITLE_MAX}
              placeholder={t('issues.form.titlePlaceholder')}
              {...register('title')}
            />
          </Field>

          <Field
            label={t('issues.type')}
            htmlFor="issueType"
            error={errors.issueType?.message}
            hint={t('issues.form.typeHint')}
          >
            <Controller
              name="issueType"
              control={control}
              render={({ field }) => (
                <Select
                  id="issueType"
                  ref={field.ref}
                  value={field.value}
                  onValueChange={field.onChange}
                  options={typeOptions}
                />
              )}
            />
          </Field>

          <Field
            label={t('issues.description')}
            htmlFor="description"
            error={errors.description?.message}
            errorValues={{ max: ISSUE_TEXT_MAX }}
            hint={t('issues.form.descriptionHint')}
          >
            <Textarea
              id="description"
              dir="auto"
              rows={4}
              maxLength={ISSUE_TEXT_MAX}
              placeholder={t('issues.form.descriptionPlaceholder')}
              {...register('description')}
            />
          </Field>
        </section>

        <section className="space-y-5 rounded-2xl border border-border bg-card p-5 shadow-sm sm:p-7">
          <div>
            <h2 className="flex items-center gap-2 font-semibold text-foreground">
              <CalendarRange aria-hidden="true" className="size-4 text-muted-foreground" />
              {t('issues.form.taskSection')}
            </h2>
            <p className="mt-1 text-xs text-muted-foreground">{t('issues.form.taskSectionHint')}</p>
          </div>

          <Field
            label={t('issues.assignedTo')}
            htmlFor="assignedToUserId"
            error={errors.assignedToUserId?.message}
            hint={access.isManager ? t('issues.form.assigneeHint') : t('issues.form.assigneeSelf')}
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

          <div className="grid gap-5 sm:grid-cols-2">
            <Field
              label={t('issues.form.startDate')}
              htmlFor="startDate"
              error={errors.startDate?.message}
            >
              <Input id="startDate" type="date" {...register('startDate')} />
            </Field>
            <Field
              label={t('issues.form.endDate')}
              htmlFor="endDate"
              error={errors.endDate?.message}
            >
              <Input id="endDate" type="date" {...register('endDate')} />
            </Field>
          </div>
        </section>

        <div className="flex flex-wrap gap-2">
          <Button type="submit" disabled={isPending}>
            {isPending ? t('issues.saving') : t('issues.createSubmit')}
          </Button>
          <Button type="button" variant="outline" onClick={onCancel} disabled={isPending}>
            {t('actions.cancel')}
          </Button>
        </div>
      </div>

      <section
        aria-labelledby="issue-customers-title"
        className="space-y-4 rounded-2xl border border-border bg-card p-5 shadow-sm sm:p-6"
      >
        <div>
          <h2
            id="issue-customers-title"
            className="flex items-center gap-2 font-semibold text-foreground"
          >
            <Users aria-hidden="true" className="size-4 text-muted-foreground" />
            {t('issues.customers.title')}
          </h2>
          <p className="mt-1 text-xs leading-5 text-muted-foreground">
            {issueType === ''
              ? t('issues.customers.chooseTypeFirst')
              : needsCustomers
                ? t('issues.customers.hint')
                : t('issues.customers.notForInstructor')}
          </p>
        </div>

        {errors.customers?.message && (
          <p role="alert" className="text-sm text-destructive">
            {t(errors.customers.message)}
          </p>
        )}

        {needsCustomers ? (
          <Controller
            name="customers"
            control={control}
            render={({ field }) => (
              <ContactPicker
                value={field.value}
                onChange={field.onChange}
                invalid={Boolean(errors.customers)}
              />
            )}
          />
        ) : (
          <p className="flex items-start gap-2 rounded-xl bg-muted/50 px-3 py-3 text-xs leading-5 text-muted-foreground">
            <Info aria-hidden="true" className="mt-0.5 size-3.5 shrink-0" />
            {issueType === ''
              ? t('issues.customers.pickerWaiting')
              : t('issues.customers.noneNeeded')}
          </p>
        )}
      </section>
    </form>
  )
}
