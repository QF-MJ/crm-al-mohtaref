import { useMemo, useState } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { AlertTriangle, ArrowRight } from 'lucide-react'
import { describeApiError, isHumanMessage, toApiError } from '@/api/errors'
import { ErrorState } from '@/components/common/ErrorState'
import { PageHeader } from '@/components/common/PageHeader'
import { paths } from '@/app/router/paths'
import { useAccess } from '@/permissions/useAccess'
import { useContactLookups } from '@/features/lookups'
import { toUpdateContactInput, type ContactEditFormValues } from '../schemas/contact.schema'
import { useContactProfile } from '../api/contacts.profile.queries'
import { canSafelyEditContactTags, profileSectionsFor } from '../lib/profileSections'
import { useUpdateContact } from '../api/contacts.queries'
import { ContactEditForm } from '../components/ContactEditForm'

type EditLocationState = {
  from?: string
  fromLabel?: string
}

export function CustomerEditPage() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const location = useLocation()
  const { studentId } = useParams<{ studentId: string }>()
  const access = useAccess()
  const canEdit = access.can('contacts.edit')
  const canReadTags = canSafelyEditContactTags(access)
  const profileSections = useMemo(() => profileSectionsFor(access), [access])
  const backTarget = (location.state as EditLocationState | null)?.from
  const backLabel =
    (location.state as EditLocationState | null)?.fromLabel ?? t('contacts.edit.backToList')
  const profileNavState = backTarget ? { from: backTarget, fromLabel: backLabel } : undefined

  const profileQuery = useContactProfile(studentId ? { studentId } : undefined, profileSections)
  const lookupsQuery = useContactLookups()
  const updateMutation = useUpdateContact()
  const [errorMessage, setErrorMessage] = useState('')
  const [phoneServerError, setPhoneServerError] = useState('')

  const contact = profileQuery.data?.contact
  const contactId = contact?.mainInfo?.id

  const defaultValues = useMemo<ContactEditFormValues | undefined>(() => {
    if (!contact?.mainInfo) return undefined
    return {
      fullName: contact.mainInfo.fullName,
      phoneNumber: contact.mainInfo.phoneNumber ?? '',
      tagIds: (contact.tags ?? []).map((tag) => tag.id),
    }
  }, [contact])

  const header = (
    <PageHeader
      backTo={studentId ? paths.studentProfile(studentId) : paths.clients}
      breadcrumb={
        <>
          <Link to={paths.clients} className="hover:text-primary hover:underline">
            {t('contacts.edit.breadcrumbClients')}
          </Link>
          <span aria-hidden="true">/</span>
          {studentId ? (
            <Link
              to={paths.studentProfile(studentId)}
              state={profileNavState}
              className="hover:text-primary hover:underline"
            >
              {t('contacts.edit.breadcrumbProfile')}
            </Link>
          ) : (
            <span>{t('contacts.edit.breadcrumbProfile')}</span>
          )}
          <span aria-hidden="true">/</span>
          <span aria-current="page">{t('contacts.edit.breadcrumbCurrent')}</span>
        </>
      }
      title={t('contacts.edit.title')}
      description={t('contacts.edit.subtitle')}
    />
  )

  if (!studentId) {
    return (
      <section className="space-y-5">
        {header}
        <ErrorState error={{ status: 404, message: t('contacts.edit.notFound') }} />
        <BackLink to={backTarget} label={backLabel} />
      </section>
    )
  }

  if (profileQuery.isLoading) {
    return (
      <section className="space-y-5">
        {header}
        <div className="space-y-3 rounded-lg border border-slate-200 bg-white p-6" aria-busy="true">
          {Array.from({ length: 6 }, (_unused, index) => (
            <div key={index} className="h-10 animate-pulse rounded-lg bg-slate-100" />
          ))}
        </div>
      </section>
    )
  }

  if (profileQuery.isError) {
    const status = toApiError(profileQuery.error).status
    if (status === 404 || status === 403) {
      return (
        <section className="space-y-5">
          {header}
          <div className="rounded-lg border border-slate-200 bg-white p-6">
            <div className="flex flex-col items-center gap-3 text-center">
              <span className="grid size-12 place-items-center rounded-lg bg-amber-50 text-amber-700 ring-1 ring-inset ring-amber-200">
                <AlertTriangle aria-hidden="true" className="size-6" />
              </span>
              <p className="text-sm font-semibold text-slate-800">
                {status === 404 ? t('contacts.edit.notFound') : t('contacts.edit.accessDenied')}
              </p>
              <p className="max-w-md text-sm leading-6 text-slate-500">
                {status === 404
                  ? t('contacts.edit.notFoundHint')
                  : t('contacts.edit.accessDeniedHint')}
              </p>
            </div>
          </div>
          <BackLink to={backTarget} label={backLabel} />
        </section>
      )
    }

    return (
      <section className="space-y-5">
        {header}
        <div className="rounded-lg border border-slate-200 bg-white">
          <ErrorState
            error={profileQuery.error}
            onRetry={() => void profileQuery.refetch()}
            isRetrying={profileQuery.isFetching}
          />
        </div>
        <BackLink to={backTarget} label={backLabel} />
      </section>
    )
  }

  if (!canEdit || !contactId || !defaultValues || !canReadTags || !contact?.tags) {
    return (
      <section className="space-y-5">
        {header}
        <div className="rounded-lg border border-slate-200 bg-white p-6">
          <div className="flex flex-col items-center gap-3 text-center">
            <span className="grid size-12 place-items-center rounded-lg bg-amber-50 text-amber-700 ring-1 ring-inset ring-amber-200">
              <AlertTriangle aria-hidden="true" className="size-6" />
            </span>
            <p className="text-sm font-semibold text-slate-800">
              {canEdit
                ? !canReadTags || !contact?.tags
                  ? t('contacts.edit.tagsPermissionRequired')
                  : t('contacts.edit.notFound')
                : t('contacts.edit.accessDenied')}
            </p>
            <p className="max-w-md text-sm leading-6 text-slate-500">
              {canEdit
                ? !canReadTags || !contact?.tags
                  ? t('contacts.edit.tagsPermissionRequiredHint')
                  : t('contacts.edit.notFoundHint')
                : t('contacts.edit.accessDeniedHint')}
            </p>
          </div>
        </div>
        <BackLink to={backTarget} label={backLabel} />
      </section>
    )
  }

  const submit = (values: ContactEditFormValues) => {
    setErrorMessage('')
    setPhoneServerError('')
    const input = toUpdateContactInput(values)
    // نمرّر أسماء الوسوم المختارة مع الطلب حتى يُحدّث الكاش محلياً بلا إعادة جلب.
    // وسوم العميل الحالية مصدر احتياطي للأسماء إن تعذّر تحميل قائمة الوسوم.
    const tagNames = new Map<string, string>([
      ...(contact?.tags ?? []).map((tag) => [tag.id, tag.name] as const),
      ...(lookupsQuery.data?.tags ?? []).map((tag) => [String(tag.id), tag.name] as const),
    ])
    const tags = input.tagIds.flatMap((tagId) => {
      const name = tagNames.get(tagId)
      return name ? [{ id: tagId, name }] : []
    })
    updateMutation.mutate(
      { contactId, input, tags },
      {
        onSuccess: () => {
          toast.success(t('contacts.edit.updateSuccess'))
          navigate(paths.studentProfile(studentId), { state: profileNavState })
        },
        onError: (error) => {
          const { status, message } = toApiError(error)
          // 409 في UpdateContactCommandHandler تعني فقط أن الرقم مستخدم لجهة تواصل أخرى
          if (status === 409) {
            setPhoneServerError(
              isHumanMessage(message) ? message : t('contacts.edit.phoneTaken'),
            )
          } else if (status === 403) {
            setErrorMessage(t('contacts.edit.accessDeniedHint'))
          } else {
            setErrorMessage(describeApiError(error, t))
          }
          toast.error(t('contacts.edit.updateFailed'))
        },
      },
    )
  }

  return (
    <section className="space-y-5">
      {header}
      <ContactEditForm
        defaultValues={defaultValues}
        tags={lookupsQuery.data?.tags ?? []}
        tagsLoading={lookupsQuery.isLoading}
        tagsUnavailable={lookupsQuery.isError}
        students={contact?.students ?? []}
        createdByUserName={contact?.mainInfo?.createdByUserName}
        isPending={updateMutation.isPending}
        errorMessage={errorMessage || undefined}
        phoneServerError={phoneServerError || undefined}
        onSubmit={submit}
        onCancel={() => navigate(paths.studentProfile(studentId), { state: profileNavState })}
      />
      <BackLink to={backTarget} label={backLabel} />
    </section>
  )
}

function BackLink({ to, label }: { to?: string; label: string }) {
  return (
    <Link
      to={to || paths.clients}
      className="inline-flex w-fit items-center gap-2 text-sm font-medium text-primary hover:underline"
    >
      <ArrowRight aria-hidden="true" className="size-4" />
      {label}
    </Link>
  )
}
