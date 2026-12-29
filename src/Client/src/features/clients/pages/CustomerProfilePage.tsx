import { useEffect, useMemo, useState, type KeyboardEvent } from 'react'
import { Link, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import type { TFunction } from 'i18next'
import { toast } from 'sonner'
import { useQueryClient } from '@tanstack/react-query'
import {
  AlertTriangle,
  ArrowRight,
  Copy,
  Info,
  LockKeyhole,
  Pencil,
  StickyNote,
} from 'lucide-react'
import { describeApiError, toApiError } from '@/api/errors'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { ErrorState } from '@/components/common/ErrorState'
import { PageHeader } from '@/components/common/PageHeader'
import { paths } from '@/app/router/paths'
import type {
  ContactProfile,
  ContactProfileSection,
  ProfileSectionKey,
  UnifiedProfile,
} from '../types'
import { contactProfileKey, useContactProfile } from '../api/contacts.profile.queries'
import { getContactProfile } from '../api/contacts.profile.api'
import { profileSectionsFor } from '../lib/profileSections'
import { leadStatusLabelFromBackend } from '../leadStatuses'
import { contactStatusLabelFromBackend } from '../contactStatuses'
import { useCreateNote } from '../api/contacts.queries'
import { useAccess } from '@/permissions/useAccess'
import { NoteForm } from '../components/NoteForm'
import type { NoteFormValues } from '../schemas/note.schema'

const SECTION_ORDER = ['campaigns', 'notes', 'tags', 'enrollments'] as const
type SectionKey = (typeof SECTION_ORDER)[number]
const PROFILE_STALE_TIME = 5 * 60_000

// يحوّل عقد الباك الجديد (contact + student لكل طالب) إلى نموذج العرض القديم
// حتى تبقى نفس واجهة «سجل الأقسام» وتُغذّى ببيانات حقيقية.
function buildProfileView(profile: UnifiedProfile, t: TFunction): ContactProfile {
  const contact = profile.contact
  const student = profile.student
  const contactInfo = contact?.mainInfo
  const studentInfo = student?.mainInfo

  const siblings = contact?.students?.length
    ? contact.students
    : studentInfo
      ? [{ id: studentInfo.id, name: studentInfo.fullName }]
      : []

  const sections = buildSections(profile, t)

  return {
    id: contactInfo?.id ?? '',
    name: contactInfo?.fullName ?? '',
    phoneNumber: contactInfo?.phoneNumber,
    createdByUserName: contactInfo?.createdByUserName,
    tags: contact?.tags ?? [],
    students: siblings.map((item) => ({
      id: item.id,
      name: item.name,
      sections: item.id === studentInfo?.id ? sections : [],
    })),
  }
}

function buildSections(profile: UnifiedProfile, t: TFunction): ContactProfileSection[] {
  const contact = profile.contact
  const student = profile.student

  const leads = student?.campaignLeads
  const notes = contact?.notes
  const contactTags = contact?.tags
  const studentTags = student?.tags
  const enrollments = student?.enrollments

  const leadRows = (leads ?? []).map((lead) => {
    const contactLabel = contactStatusLabelFromBackend(lead.contactStatus)
    return {
      title: lead.campaignTitle,
      meta: leadStatusLabelFromBackend(lead.leadStatus) ?? lead.leadStatus,
      description: contactLabel
        ? `${t('contacts.contactStatus')}: ${contactLabel}`
        : undefined,
    }
  })

  const noteRows = (notes ?? []).map((note) => ({
    title: note.text,
    description: note.createdByUserName
      ? t('contacts.profile.addedBy', { name: note.createdByUserName })
      : undefined,
  }))

  const tagRows = [
    ...(contactTags ?? []).map((tag) => ({
      title: tag.name,
      meta: t('contacts.profile.contactTag'),
    })),
    ...(studentTags ?? []).map((tag) => ({
      title: tag.name,
      meta: t('contacts.profile.studentTag'),
    })),
  ]
  const enrollmentRows = (enrollments ?? []).map((enrollment) => ({
    title: enrollment.courseName || t('contacts.profile.unknownCourse'),
    description: [
      enrollment.totalPayment !== undefined
        ? t('contacts.profile.totalPayment', { amount: enrollment.totalPayment })
        : undefined,
      enrollment.payments?.length
        ? t('contacts.profile.paymentCount', { count: enrollment.payments.length })
        : undefined,
      enrollment.createdByUserName
        ? t('contacts.profile.addedBy', { name: enrollment.createdByUserName })
        : undefined,
    ]
      .filter(Boolean)
      .join(' · '),
  }))

  return [
    toSection('campaigns', leads, leadRows),
    toSection('notes', notes, noteRows),
    toSection(
      'tags',
      contactTags === undefined && studentTags === undefined ? undefined : tagRows,
      tagRows,
    ),
    toSection('enrollments', enrollments, enrollmentRows),
  ]
}

function toSection(
  key: ProfileSectionKey,
  source: unknown[] | undefined,
  rows: ContactProfileSection['rows'],
): ContactProfileSection {
  return {
    key,
    state: source === undefined ? 'unavailable' : rows.length > 0 ? 'loaded' : 'empty',
    rows,
  }
}

type ProfileLocationState = {
  from?: string
  fromLabel?: string
}

export function CustomerProfilePage() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const location = useLocation()
  const { studentId } = useParams<{ studentId: string }>()
  const access = useAccess()
  const canEdit = access.can('contacts.edit')
  const profileSections = useMemo(() => profileSectionsFor(access), [access])
  const [searchParams, setSearchParams] = useSearchParams()
  const queryClient = useQueryClient()
  const profileQuery = useContactProfile(studentId, profileSections)

  // بعد أول فتح لملف ولي الأمر، نحمّل ملفات جميع أبنائه بالخلفية.
  // كل طالب له queryKey مستقل، لذلك يصبح التبديل بين الطلاب قراءة فورية من الكاش.
  useEffect(() => {
    const siblingIds = profileQuery.data?.contact?.students?.map((student) => student.id) ?? []
    if (siblingIds.length < 2) return

    void Promise.all(
      siblingIds
        .filter((id) => id && id !== studentId)
        .map((id) =>
          queryClient.prefetchQuery({
            queryKey: contactProfileKey(id, profileSections),
            queryFn: ({ signal }) => getContactProfile(id, profileSections, signal),
            staleTime: PROFILE_STALE_TIME,
          }),
        ),
    )
  }, [profileQuery.data?.contact?.students, queryClient, studentId, profileSections])
  const profile = useMemo(
    () => (profileQuery.data ? buildProfileView(profileQuery.data, t) : undefined),
    [profileQuery.data, t],
  )
  const createNoteMutation = useCreateNote()
  // القادم من زر «إضافة ملاحظة» في الجدول يصل بـ ?note=1 فيفتح النموذج مباشرة
  const [noteOpen, setNoteOpen] = useState(() => searchParams.get('note') === '1')
  const [noteError, setNoteError] = useState('')
  const [activeSection, setActiveSection] = useState<SectionKey>(SECTION_ORDER[0])
  const backTarget = (location.state as ProfileLocationState | null)?.from
  const backLabel =
    (location.state as ProfileLocationState | null)?.fromLabel ?? t('contacts.profile.backToList')

  const closeNoteForm = () => {
    setNoteOpen(false)
    setNoteError('')
    if (searchParams.has('note')) {
      const next = new URLSearchParams(searchParams)
      next.delete('note')
      setSearchParams(next, { replace: true })
    }
  }

  const submitNote = (values: NoteFormValues) => {
    if (!profile?.id) return
    setNoteError('')
    createNoteMutation.mutate(
      { contactId: profile.id, input: values },
      {
        onSuccess: () => {
          toast.success(t('contacts.noteCreateSuccess'))
          closeNoteForm()
        },
        onError: (error) => {
          setNoteError(describeApiError(error, t))
          toast.error(t('contacts.noteCreateFailed'))
        },
      },
    )
  }

  const header = (
    <PageHeader
      backTo={backTarget || paths.clients}
      backLabel={backLabel}
      breadcrumb={
        <>
          <Link to={paths.clients} className="hover:text-primary hover:underline">
            {t('contacts.profile.breadcrumbClients')}
          </Link>
          <span aria-hidden="true">/</span>
          <span aria-current="page">{t('contacts.profile.breadcrumbCurrent')}</span>
        </>
      }
      title={t('contacts.profile.title')}
      description={t('contacts.profile.subtitle')}
      actions={
        canEdit && profile && studentId ? (
          <Button
            type="button"
            size="sm"
            onClick={() =>
              navigate(paths.studentProfileEdit(studentId), {
                state: backTarget ? { from: backTarget, fromLabel: backLabel } : undefined,
              })
            }
          >
            <Pencil aria-hidden="true" />
            {t('actions.edit')}
          </Button>
        ) : (
          <Badge variant="info">{t('contacts.profile.readOnly')}</Badge>
        )
      }
    />
  )

  if (!studentId) {
    return (
      <section className="space-y-5">
        {header}
        <ErrorState error={{ status: 404, message: t('contacts.profile.notFound') }} />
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
            <div key={index} className="h-9 animate-pulse rounded-md bg-slate-100" />
          ))}
        </div>
      </section>
    )
  }

  if (profileQuery.isError || !profile) {
    const status = toApiError(profileQuery.error).status
    return (
      <section className="space-y-5">
        {header}
        {status === 404 || status === 403 ? (
          <div className="rounded-lg border border-slate-200 bg-white p-6">
            <div className="flex flex-col items-center gap-3 text-center">
              <span className="grid size-12 place-items-center rounded-lg bg-amber-50 text-amber-700 ring-1 ring-inset ring-amber-200">
                <AlertTriangle aria-hidden="true" className="size-6" />
              </span>
              <p className="text-sm font-semibold text-slate-800">
                {status === 404
                  ? t('contacts.profile.notFound')
                  : t('contacts.profile.accessDenied')}
              </p>
              <p className="max-w-md text-sm leading-6 text-slate-500">
                {status === 404
                  ? t('contacts.profile.notFoundHint')
                  : t('contacts.profile.accessDeniedHint')}
              </p>
            </div>
          </div>
        ) : (
          <div className="rounded-lg border border-slate-200 bg-white">
            <ErrorState
              error={profileQuery.error}
              onRetry={() => void profileQuery.refetch()}
              isRetrying={profileQuery.isFetching}
            />
          </div>
        )}
        <BackLink to={backTarget} label={backLabel} />
      </section>
    )
  }

  const students = profile.students
  const activeStudent = students.find((student) => student.id === studentId) ?? students[0]
  const sectionsByKey = new Map(
    activeStudent?.sections.map((section) => [section.key, section]) ?? [],
  )

  function handleTabKeyDown(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    let nextIndex: number | undefined
    // RTL: السهم لليسار يتقدّم بصرياً بين التبويبات
    if (event.key === 'ArrowLeft') nextIndex = (index + 1) % students.length
    if (event.key === 'ArrowRight') nextIndex = (index - 1 + students.length) % students.length
    if (event.key === 'Home') nextIndex = 0
    if (event.key === 'End') nextIndex = students.length - 1
    if (nextIndex === undefined) return
    event.preventDefault()
    navigate(paths.studentProfile(students[nextIndex].id))
  }

  const section = sectionsByKey.get(activeSection)

  return (
    <section className="space-y-4">
      {header}

      {students.length > 0 && (
        <div className="rounded-xl border border-border bg-card shadow-sm p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <span
                aria-hidden="true"
                className="grid size-8 shrink-0 place-items-center rounded-full bg-primary/10 text-sm font-bold text-primary"
              >
                {profile.name.trim().charAt(0) || '—'}
              </span>
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-foreground" dir="auto">
                  {profile.name}
                </p>
                <p className="text-xs text-muted-foreground">
                  {t('contacts.profile.studentsCount', { count: students.length })}
                </p>
              </div>
            </div>
            {students.length > 1 && (
              <p className="text-xs text-muted-foreground">{t('contacts.profile.familyHint')}</p>
            )}
          </div>
          <ul role="tablist" aria-label={t('contacts.profile.students')} className="ws-tree">
            {students.map((student, index) => {
              const selected = activeStudent?.id === student.id
              return (
                <li key={student.id}>
                  <button
                    id={`contact-student-tab-${student.id}`}
                    type="button"
                    role="tab"
                    aria-selected={selected}
                    aria-controls="contact-profile-panels"
                    tabIndex={selected ? 0 : -1}
                    onClick={() => {
                      if (!selected) navigate(paths.studentProfile(student.id), { replace: true })
                    }}
                    onKeyDown={(event) => handleTabKeyDown(event, index)}
                    className={`flex min-w-44 items-center gap-2.5 rounded-lg border px-3 py-2 text-start transition-[background-color,border-color,box-shadow] duration-200 ${
                      selected
                        ? 'border-primary/50 bg-primary/5 shadow-[0_0_0_3px] shadow-primary/10'
                        : 'border-border bg-card hover:border-input hover:bg-muted'
                    }`}
                  >
                    <span
                      aria-hidden="true"
                      className={`grid size-7 shrink-0 place-items-center rounded-full text-xs font-bold transition-colors ${
                        selected
                          ? 'bg-primary text-primary-foreground'
                          : 'bg-muted text-foreground/70'
                      }`}
                    >
                      {student.name.trim().charAt(0) || '—'}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span
                        className="block truncate text-sm font-semibold text-foreground"
                        dir="auto"
                      >
                        {student.name}
                      </span>
                      <span
                        className={`block text-xs ${selected ? 'text-primary' : 'text-muted-foreground'}`}
                      >
                        {selected ? t('contacts.profile.viewing') : student.grade || '\u00a0'}
                      </span>
                    </span>
                  </button>
                </li>
              )
            })}
          </ul>
        </div>
      )}

      <div className="grid items-start gap-4 lg:grid-cols-[19rem_minmax(0,1fr)]">
        <aside className="overflow-hidden rounded-xl border border-border bg-card shadow-sm">
          <IdentityCard profile={profile} />

          {students.length === 0 && (
            <p className="border-t border-border p-4 text-xs leading-6 text-muted-foreground">
              <b className="font-semibold text-foreground">{t('contacts.profile.noStudents')}</b>{' '}
              {t('contacts.profile.noStudentsHint')}
            </p>
          )}

          <p className="flex items-start gap-2 border-t border-border p-4 text-xs leading-5 text-muted-foreground">
            {canEdit ? (
              <Info aria-hidden="true" className="mt-0.5 size-3.5 shrink-0" />
            ) : (
              <LockKeyhole aria-hidden="true" className="mt-0.5 size-3.5 shrink-0" />
            )}
            <span>
              {canEdit ? t('contacts.profile.editHint') : t('contacts.profile.readOnlyHint')}
            </span>
          </p>
        </aside>

        <div
          key={activeStudent?.id ?? 'none'}
          className="ui-fade-up min-w-0 overflow-hidden rounded-xl border border-border bg-card shadow-sm"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-3">
            <div
              role="tablist"
              aria-label={t('contacts.profile.students')}
              className="-mb-px flex gap-1 overflow-x-auto"
            >
              {SECTION_ORDER.map((key) => {
                const item = sectionsByKey.get(key)
                const selected = key === activeSection
                return (
                  <button
                    key={key}
                    type="button"
                    role="tab"
                    aria-selected={selected}
                    aria-controls="contact-profile-panels"
                    onClick={() => setActiveSection(key)}
                    className={`flex shrink-0 items-center gap-1.5 whitespace-nowrap border-b-2 px-2.5 py-3 text-sm transition-colors ${
                      selected
                        ? 'border-primary font-semibold text-foreground'
                        : 'border-transparent text-muted-foreground hover:text-foreground'
                    }`}
                  >
                    {t(`contacts.profile.sections.${key}`)}
                    {item?.state === 'loaded' && (
                      <span className="rounded bg-muted px-1.5 text-xs tabular-nums text-muted-foreground">
                        {item.rows.length}
                      </span>
                    )}
                    {item?.state === 'unavailable' && (
                      <span aria-hidden="true" className="size-1.5 rounded-full bg-rose-500" />
                    )}
                  </button>
                )
              })}
            </div>
            <Button
              type="button"
              variant={noteOpen ? 'outline' : 'default'}
              size="sm"
              onClick={() => (noteOpen ? closeNoteForm() : setNoteOpen(true))}
              aria-expanded={noteOpen}
              aria-controls={noteOpen ? 'customer-note-form' : undefined}
              className="my-2"
            >
              <StickyNote aria-hidden="true" />
              {noteOpen ? t('contacts.hideNote') : t('contacts.addNote')}
            </Button>
          </div>

          {noteOpen && (
            <div id="customer-note-form" className="border-b border-border bg-muted/40 p-4">
              <p className="mb-3 text-xs leading-5 text-muted-foreground">
                {t('contacts.profile.noteHint')}
              </p>
              <NoteForm
                contactName={profile.name}
                isPending={createNoteMutation.isPending}
                errorMessage={noteError}
                onSubmit={submitNote}
                onCancel={closeNoteForm}
              />
            </div>
          )}

          {activeStudent && (
            <p className="flex items-center gap-2 border-b border-border px-4 py-2 text-xs text-muted-foreground">
              <Info aria-hidden="true" className="size-3.5 shrink-0" />
              {t('contacts.profile.scopeNote', { name: activeStudent.name })}
            </p>
          )}

          <div
            id="contact-profile-panels"
            role="tabpanel"
            aria-labelledby={activeStudent ? `contact-student-tab-${activeStudent.id}` : undefined}
          >
            {activeStudent ? (
              <SectionRows section={section} />
            ) : (
              <p className="px-4 py-10 text-center text-sm text-muted-foreground">
                {t('contacts.profile.noStudents')}
              </p>
            )}
          </div>
        </div>
      </div>
    </section>
  )
}

function IdentityCard({ profile }: { profile: ContactProfile }) {
  const { t } = useTranslation()
  const initial = profile.name.trim().charAt(0) || '—'

  return (
    <div className="p-4">
      <div className="flex items-center gap-3">
        <span
          aria-hidden="true"
          className="grid size-11 shrink-0 place-items-center rounded-full bg-primary/10 text-lg font-bold text-primary"
        >
          {initial}
        </span>
        <div className="min-w-0">
          <h2 className="truncate text-lg font-bold leading-tight text-foreground" dir="auto">
            {profile.name}
          </h2>
          <p className="text-xs text-muted-foreground">{t('contacts.profile.contactHint')}</p>
        </div>
      </div>
      {profile.tags.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-1">
          {profile.tags.map((tag) => (
            <Badge key={tag.id}>{tag.name}</Badge>
          ))}
        </div>
      )}
      <dl className="mt-4 space-y-3">
        <DetailItem
          label={t('contacts.profile.students')}
          value={t('contacts.profile.studentsCount', { count: profile.students.length })}
        />
        {profile.phoneNumber && (
          <DetailItem
            label={t('contacts.profile.phone')}
            value={profile.phoneNumber}
            ltr
            copyable
          />
        )}
        {profile.createdByUserName && (
          <DetailItem label={t('contacts.profile.createdBy')} value={profile.createdByUserName} />
        )}
      </dl>
    </div>
  )
}

function SectionRows({ section }: { section?: ContactProfileSection }) {
  const { t } = useTranslation()
  const state = section?.state ?? 'unavailable'
  const rows = section?.rows ?? []

  if (state === 'unavailable') {
    return (
      <p className="flex items-center justify-center gap-2 px-4 py-10 text-sm text-muted-foreground">
        <AlertTriangle aria-hidden="true" className="size-4 shrink-0 text-rose-600" />
        {t('contacts.profile.unavailableSection')}
      </p>
    )
  }
  if (rows.length === 0) {
    return (
      <p className="px-4 py-10 text-center text-sm text-muted-foreground">
        {t('contacts.profile.emptySection')}
      </p>
    )
  }
  return (
    <ul className="divide-y divide-border">
      {rows.map((row, index) => (
        <li
          key={`${row.title}-${index}`}
          className="grid gap-1 px-4 py-3 text-sm sm:grid-cols-[minmax(0,1fr)_auto] sm:items-start sm:gap-4"
        >
          <div className="min-w-0">
            <p className="font-semibold text-foreground" dir="auto">
              {row.title}
            </p>
            {row.description && (
              <p className="mt-0.5 text-xs leading-5 text-muted-foreground" dir="auto">
                {row.description}
              </p>
            )}
          </div>
          <div className="flex items-center gap-2 sm:justify-end">
            {row.meta && <Badge>{row.meta}</Badge>}
            {row.date && (
              <span dir="ltr" className="whitespace-nowrap text-xs text-muted-foreground">
                {row.date}
              </span>
            )}
          </div>
        </li>
      ))}
    </ul>
  )
}

function DetailItem({
  label,
  value,
  ltr = false,
  copyable = false,
}: {
  label: string
  value?: string
  ltr?: boolean
  copyable?: boolean
}) {
  const { t } = useTranslation()
  const text = value?.trim()
  const copy = () => {
    if (!text) return
    void navigator.clipboard
      .writeText(text)
      .then(() => toast.success(t('shell.copied')))
      .catch(() => toast.error(t('shell.copyFailed')))
  }
  return (
    <div className="space-y-1">
      <dt className="text-xs text-slate-500">{label}</dt>
      <dd className="flex items-center gap-1.5">
        <span
          className="truncate text-sm font-medium text-slate-800"
          dir={ltr ? 'ltr' : 'auto'}
          title={value}
        >
          {text || '—'}
        </span>
        {copyable && text && (
          <button
            type="button"
            onClick={copy}
            aria-label={t('shell.copy')}
            title={t('shell.copy')}
            className="grid size-7 shrink-0 place-items-center rounded-lg text-muted-foreground transition-colors hover:bg-brand-soft hover:text-primary"
          >
            <Copy aria-hidden="true" className="size-3.5" />
          </button>
        )}
      </dd>
    </div>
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
