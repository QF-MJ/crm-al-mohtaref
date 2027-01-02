import { useEffect, type ReactNode } from 'react'
import { Controller, useForm, useWatch, type FieldError } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useTranslation } from 'react-i18next'
import { AlertCircle, Check, Info, Search, UsersRound, X } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { LoadMoreButton, useLookupOptions, type LookupItem } from '@/features/lookups'
import {
  CONTACT_NAME_MAX_LENGTH,
  CONTACT_PHONE_MAX_LENGTH,
  contactEditSchema,
  type ContactEditFormValues,
} from '../schemas/contact.schema'
import type { ContactStudent } from '../types'

interface ContactEditFormProps {
  defaultValues: ContactEditFormValues
  /** Tags the contact has now */
  currentTags: LookupItem[]
  students: ContactStudent[]
  createdByUserName?: string
  isPending: boolean
  errorMessage?: string
  /** رسالة من الخادم تخص رقم الهاتف (409: الرقم مستخدم لجهة تواصل أخرى) */
  phoneServerError?: string
  onSubmit: (values: ContactEditFormValues, tags: LookupItem[]) => void
  onCancel: () => void
}

export function ContactEditForm({
  defaultValues,
  currentTags,
  students,
  createdByUserName,
  isPending,
  errorMessage,
  phoneServerError,
  onSubmit,
  onCancel,
}: ContactEditFormProps) {
  const { t } = useTranslation()

  const {
    register,
    control,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isDirty },
  } = useForm<ContactEditFormValues>({
    resolver: zodResolver(contactEditSchema),
    defaultValues,
    mode: 'onSubmit',
  })

  // تحديث النموذج عند وصول بيانات الملف أو تغيير الطالب المفتوح
  useEffect(() => {
    reset(defaultValues)
  }, [defaultValues, reset])

  // خطأ الخادم يظهر تحت حقل الهاتف نفسه، ويزول عند تعديل الرقم (إعادة التحقق onChange)
  useEffect(() => {
    if (phoneServerError) {
      setError('phoneNumber', { type: 'server', message: phoneServerError }, { shouldFocus: true })
    }
  }, [phoneServerError, setError])

  // رسائل التحقق المحلية مفاتيح ترجمة، أما رسائل الخادم فنص جاهز
  const fieldError = (error?: FieldError) =>
    error?.message ? (error.type === 'server' ? error.message : t(error.message)) : undefined

  const fullName = useWatch({ control, name: 'fullName' })
  const selectedTagIds = useWatch({ control, name: 'tagIds' }) ?? []
  const initial = fullName?.trim().charAt(0) || '—'

  const tagOptions = useLookupOptions('tags', { selectedIds: selectedTagIds, known: currentTags })
  const visibleTags = tagOptions.items
  const selectedTags = tagOptions.selected
  const searchingTags = tagOptions.query.trim() !== ''

  return (
    <form
      onSubmit={handleSubmit((values) => onSubmit(values, selectedTags))}
      noValidate
      className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_18rem] lg:items-start"
    >
      <div className="space-y-4">
        {errorMessage && (
          <div
            role="alert"
            className="flex items-start gap-3 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
          >
            <AlertCircle aria-hidden="true" className="mt-0.5 size-[18px] shrink-0" />
            <p className="leading-6">{errorMessage}</p>
          </div>
        )}

        <section className="rounded-lg border border-slate-200 bg-white p-5 sm:p-6">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              {t('contacts.edit.contactSection')}
            </h2>
            <p className="mt-1 text-xs leading-6 text-slate-500">
              {t('contacts.edit.contactSectionHint')}
            </p>
          </div>

          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <Field
              label={t('contacts.edit.fullName')}
              htmlFor="contact-full-name"
              hint={t('contacts.edit.fullNameHint')}
              error={fieldError(errors.fullName)}
            >
              <Input
                id="contact-full-name"
                dir="auto"
                autoComplete="off"
                maxLength={CONTACT_NAME_MAX_LENGTH}
                aria-invalid={Boolean(errors.fullName)}
                {...register('fullName')}
              />
            </Field>

            <Field
              label={t('contacts.edit.phone')}
              htmlFor="contact-phone"
              hint={t('contacts.edit.phoneHint')}
              error={fieldError(errors.phoneNumber)}
            >
              <Input
                id="contact-phone"
                dir="ltr"
                type="tel"
                inputMode="tel"
                autoComplete="tel"
                maxLength={CONTACT_PHONE_MAX_LENGTH}
                aria-invalid={Boolean(errors.phoneNumber)}
                {...register('phoneNumber')}
              />
            </Field>
          </div>
        </section>

        <section className="rounded-lg border border-slate-200 bg-white p-5 sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0">
              <h2 className="flex items-center gap-2 text-base font-semibold text-slate-900">
                {t('contacts.edit.tagsSection')}
                {selectedTags.length > 0 && (
                  <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-teal-600 px-1.5 text-[11px] font-semibold leading-none text-white">
                    {selectedTags.length}
                  </span>
                )}
              </h2>
              <p className="mt-1 text-xs leading-6 text-slate-500">
                {t('contacts.edit.tagsSectionHint')}
              </p>
            </div>
            {selectedTags.length > 0 && (
              <Controller
                name="tagIds"
                control={control}
                render={({ field }) => (
                  <button
                    type="button"
                    onClick={() => field.onChange([])}
                    className="text-xs font-medium text-teal-700 underline-offset-2 hover:text-teal-800 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 focus-visible:ring-offset-2"
                  >
                    {t('contacts.edit.clearTags')}
                  </button>
                )}
              />
            )}
          </div>

          <Controller
            name="tagIds"
            control={control}
            render={({ field }) => {
              const toggle = (id: string) =>
                field.onChange(
                  field.value.includes(id)
                    ? field.value.filter((valueItem) => valueItem !== id)
                    : [...field.value, id],
                )

              return (
                <div className="mt-4 space-y-3">
                  {errors.tagIds && (
                    <p role="alert" className="text-sm text-destructive">
                      {fieldError(errors.tagIds as FieldError)}
                    </p>
                  )}
                  {selectedTags.length > 0 && (
                    <div>
                      <p className="mb-1.5 text-[11px] font-medium text-slate-500">
                        {t('contacts.edit.selectedTags')}
                      </p>
                      <div className="flex flex-wrap gap-2">
                        {selectedTags.map((tag) => (
                          <button
                            key={tag.id}
                            type="button"
                            onClick={() => toggle(tag.id)}
                            className="group inline-flex max-w-full items-center gap-1.5 rounded-full border border-teal-600 bg-teal-600 pe-2 ps-3 py-1.5 text-sm font-medium text-white shadow-sm transition-colors hover:bg-teal-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 focus-visible:ring-offset-2"
                            title={tag.name}
                          >
                            <span className="truncate">{tag.name}</span>
                            <span className="grid size-5 place-items-center rounded-full bg-white/15 transition-colors group-hover:bg-white/25">
                              <X aria-hidden="true" className="size-3.5" />
                            </span>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {(searchingTags || tagOptions.hasMore || visibleTags.length > 8) && (
                    <div className="relative">
                      <label className="sr-only" htmlFor="contact-tag-search">
                        {t('contacts.edit.searchTags')}
                      </label>
                      <Search
                        aria-hidden="true"
                        className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-slate-400"
                      />
                      <Input
                        id="contact-tag-search"
                        value={tagOptions.query}
                        onChange={(event) => tagOptions.onQueryChange(event.target.value)}
                        onKeyDown={(event) => {
                          if (event.key === 'Enter') event.preventDefault()
                        }}
                        placeholder={t('contacts.edit.searchTags')}
                        className="h-9 ps-9 text-sm"
                      />
                    </div>
                  )}

                  {tagOptions.isLoading ? (
                    <div className="flex flex-wrap gap-2" aria-hidden="true">
                      {Array.from({ length: 4 }, (_unused, index) => (
                        <span
                          key={index}
                          className="h-8 w-24 animate-pulse rounded-full bg-slate-100"
                        />
                      ))}
                    </div>
                  ) : tagOptions.isError ? (
                    <p className="flex items-start gap-2 rounded-md bg-amber-50 px-3 py-2 text-xs leading-6 text-amber-800">
                      <Info aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
                      {t('contacts.edit.tagsUnavailable')}
                    </p>
                  ) : visibleTags.length === 0 && !searchingTags ? (
                    <p className="flex items-start gap-2 rounded-md bg-slate-50 px-3 py-2 text-xs leading-6 text-slate-600">
                      <Info aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-primary" />
                      {t('contacts.edit.tagsEmpty')}
                    </p>
                  ) : visibleTags.length === 0 ? (
                    <p className="py-2 text-sm text-slate-500">{t('contacts.edit.noTagsMatch')}</p>
                  ) : (
                    <div
                      className="flex max-h-52 flex-wrap gap-2 overflow-y-auto pe-1"
                      role="group"
                      aria-label={t('contacts.edit.tagsSection')}
                    >
                      {visibleTags.map((tag) => {
                        const active = field.value.includes(tag.id)
                        return (
                          <button
                            key={tag.id}
                            type="button"
                            aria-pressed={active}
                            onClick={() => toggle(tag.id)}
                            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm font-medium transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 focus-visible:ring-offset-1 ${
                              active
                                ? 'border-teal-600 bg-teal-50 text-teal-800 shadow-sm'
                                : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:bg-slate-50 hover:text-slate-800'
                            }`}
                          >
                            {active && <Check aria-hidden="true" className="size-3.5" />}
                            <span>{tag.name}</span>
                          </button>
                        )
                      })}
                      <LoadMoreButton options={tagOptions} className="rounded-full" />
                    </div>
                  )}
                </div>
              )
            }}
          />
        </section>

        <div className="flex flex-wrap gap-3">
          <Button type="submit" disabled={isPending || !isDirty}>
            {isPending ? t('contacts.edit.saving') : t('contacts.edit.save')}
          </Button>
          <Button type="button" variant="outline" onClick={onCancel} disabled={isPending}>
            {t('actions.cancel')}
          </Button>
        </div>
      </div>

      <aside className="rounded-lg border border-slate-200 bg-white p-4 lg:sticky lg:top-4">
        <div className="flex items-center gap-3">
          <span
            aria-hidden="true"
            className="grid size-10 shrink-0 place-items-center rounded-xl bg-teal-50 text-base font-bold text-teal-800"
          >
            {initial}
          </span>
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-slate-800" dir="auto">
              {fullName?.trim() || t('contacts.edit.unnamedContact')}
            </p>
            <p className="text-[11px] text-slate-500">{t('contacts.edit.summaryTitle')}</p>
          </div>
        </div>

        <div className="mt-4 border-t border-slate-200 pt-3">
          <h3 className="flex items-center gap-1.5 text-xs font-semibold text-slate-700">
            <UsersRound aria-hidden="true" className="size-4 text-primary" />
            {t('contacts.edit.studentsTitle')}
            <Badge variant="neutral" className="ms-auto">
              {students.length}
            </Badge>
          </h3>
          <p className="mt-1 text-[11px] leading-5 text-slate-500">
            {t('contacts.edit.studentsHint')}
          </p>
          {students.length === 0 ? (
            <p className="mt-2 text-xs text-slate-500">{t('contacts.edit.noStudents')}</p>
          ) : (
            <ul className="mt-2 flex flex-wrap gap-1.5">
              {students.map((student) => (
                <li
                  key={student.id}
                  className="max-w-full truncate rounded-md border border-slate-200 bg-slate-50 px-2 py-1 text-[11px] text-slate-700"
                  dir="auto"
                  title={student.name}
                >
                  {student.name?.trim() || '—'}
                </li>
              ))}
            </ul>
          )}
        </div>

        {createdByUserName && (
          <div className="mt-3 border-t border-slate-200 pt-3">
            <p className="text-[11px] text-slate-500">{t('contacts.edit.createdBy')}</p>
            <p className="mt-0.5 truncate text-xs font-medium text-slate-700" dir="auto">
              {createdByUserName}
            </p>
          </div>
        )}
      </aside>
    </form>
  )
}

function Field({
  label,
  htmlFor,
  hint,
  error,
  children,
}: {
  label: string
  htmlFor: string
  hint?: string
  error?: string
  children: ReactNode
}) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={htmlFor}>{label}</Label>
      {children}
      {hint && !error && <p className="text-xs leading-5 text-slate-400">{hint}</p>}
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
    </div>
  )
}
