import { useEffect, useMemo, useState, type KeyboardEvent } from 'react'
import { Link, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import {
  AlertTriangle,
  ArrowRight,
  BookPlus,
  Copy,
  Pencil,
  StickyNote,
  UserPen,
} from 'lucide-react'
import { describeApiError, toApiError } from '@/api/errors'
import { Button } from '@/components/ui/button'
import { ErrorState } from '@/components/common/ErrorState'
import { PageHeader } from '@/components/common/PageHeader'
import { paths } from '@/app/router/paths'
import { useAccess } from '@/permissions/useAccess'
import { useContactProfile } from '../api/contacts.profile.queries'
import type { ProfileTarget } from '../api/contacts.profile.api'
import { useCreateNote } from '../api/contacts.queries'
import { BASE_SECTIONS, profileTabsFor, type ProfileTabKey } from '../lib/profileSections'
import { NoteForm } from '../components/NoteForm'
import { ProfileTabPanel } from '../components/ProfileTabPanel'
import { StudentEditDialog } from '../components/StudentEditDialog'
import type { NoteFormValues } from '../schemas/note.schema'
import type { ContactMainInfo, ContactStudent } from '../types'

type ProfileLocationState = {
  from?: string
  fromLabel?: string
}

/**
 * الملف الموحد للعميل: GET /api/contacts/profile.
 * - يُفتح بمعرّف الطالب (/clients/students/:studentId) أو بمعرّف جهة الاتصال (/clients/contacts/:contactId).
 *   عند الفتح بجهة الاتصال وله طلاب، ننتقل لأول طالب تلقائياً لأن أقسام الطالب تحتاج StudentId.
 * - الطلب الأول: البيانات الرئيسية والطلاب فقط، وكل تبويب يجلب أقسامه عند فتحه (Lazy Loading).
 * - التبويبات الظاهرة هي المسموحة للمستخدم فقط، ويُفتح أولها تلقائياً.
 */
export function CustomerProfilePage() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const location = useLocation()
  const { studentId, contactId } = useParams<{ studentId?: string; contactId?: string }>()
  const access = useAccess()
  const [searchParams, setSearchParams] = useSearchParams()
  const locationState = location.state as ProfileLocationState | null

  const target = useMemo<ProfileTarget | undefined>(
    () => (studentId ? { studentId } : contactId ? { contactId } : undefined),
    [studentId, contactId],
  )
  const baseQuery = useContactProfile(target, BASE_SECTIONS)
  const contact = baseQuery.data?.contact
  const mainInfo = contact?.mainInfo
  const students = contact?.students ?? []

  // فتح بمعرّف جهة الاتصال: اختر أول طالب تلقائياً (إن وُجد) مع الإبقاء على حالة الرجوع
  const firstStudentId = students[0]?.id
  useEffect(() => {
    if (contactId && firstStudentId) {
      navigate(
        { pathname: paths.studentProfile(firstStudentId), search: location.search },
        { replace: true, state: location.state },
      )
    }
  }, [contactId, firstStudentId, navigate, location.search, location.state])

  const tabs = useMemo(() => profileTabsFor(access, Boolean(studentId)), [access, studentId])
  const requestedTab = searchParams.get('tab') as ProfileTabKey | null
  const activeTab = tabs.find((tab) => tab.key === requestedTab) ?? tabs[0]
  const tabQuery = useContactProfile(target, activeTab?.sections ?? [], Boolean(activeTab))

  const createNoteMutation = useCreateNote()
  const [noteOpen, setNoteOpen] = useState(() => searchParams.get('note') === '1')
  const [noteError, setNoteError] = useState('')
  const [editingStudent, setEditingStudent] = useState(false)
  const backTarget = locationState?.from
  const backLabel = locationState?.fromLabel ?? t('contacts.profile.backToList')
  const canEditContact = access.can('contacts.edit')

  const selectTab = (key: ProfileTabKey) => {
    const next = new URLSearchParams(searchParams)
    next.set('tab', key)
    setSearchParams(next, { replace: true, state: location.state })
  }

  const closeNoteForm = () => {
    setNoteOpen(false)
    setNoteError('')
    if (searchParams.has('note')) {
      const next = new URLSearchParams(searchParams)
      next.delete('note')
      setSearchParams(next, { replace: true, state: location.state })
    }
  }

  const submitNote = (values: NoteFormValues) => {
    if (!mainInfo?.id) return
    setNoteError('')
    createNoteMutation.mutate(
      { contactId: mainInfo.id, input: values },
      {
        onSuccess: () => {
          toast.success(t('contacts.noteCreateSuccess'))
          closeNoteForm()
          if (activeTab?.key !== 'notes' && tabs.some((tab) => tab.key === 'notes')) {
            selectTab('notes')
          }
        },
        // الصلاحية النهائية في الباك: نعرض رسالته كما هي
        onError: (error) => setNoteError(describeApiError(error, t)),
      },
    )
  }

  const goToStudent = (id: string) =>
    navigate(
      { pathname: paths.studentProfile(id), search: location.search },
      { replace: true, state: location.state },
    )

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
        canEditContact && mainInfo && studentId ? (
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
        ) : null
      }
    />
  )

  if (!target) {
    return (
      <section className="space-y-5">
        {header}
        <ErrorState error={{ status: 404, message: t('contacts.profile.notFound') }} />
        <BackLink to={backTarget} label={backLabel} />
      </section>
    )
  }

  if (baseQuery.isLoading || (contactId && students.length > 0)) {
    return (
      <section className="space-y-5">
        {header}
        <div className="space-y-3 rounded-lg border border-border bg-card p-6" aria-busy="true">
          {Array.from({ length: 6 }, (_unused, index) => (
            <div key={index} className="h-9 animate-pulse rounded-md bg-muted" />
          ))}
        </div>
      </section>
    )
  }

  if (baseQuery.isError || !mainInfo) {
    const status = toApiError(baseQuery.error).status
    return (
      <section className="space-y-5">
        {header}
        {status === 404 || status === 403 ? (
          <div className="rounded-lg border border-border bg-card p-6">
            <div className="flex flex-col items-center gap-3 text-center">
              <span className="grid size-12 place-items-center rounded-lg bg-amber-50 text-amber-700 ring-1 ring-inset ring-amber-200">
                <AlertTriangle aria-hidden="true" className="size-6" />
              </span>
              <p className="text-sm font-semibold">
                {status === 404
                  ? t('contacts.profile.notFound')
                  : t('contacts.profile.accessDenied')}
              </p>
              <p className="max-w-md text-sm leading-6 text-muted-foreground">
                {describeApiError(baseQuery.error, t)}
              </p>
            </div>
          </div>
        ) : (
          <div className="rounded-lg border border-border bg-card">
            <ErrorState
              error={baseQuery.error}
              onRetry={() => void baseQuery.refetch()}
              isRetrying={baseQuery.isFetching}
            />
          </div>
        )}
        <BackLink to={backTarget} label={backLabel} />
      </section>
    )
  }

  const activeStudent = students.find((student) => student.id === studentId)

  return (
    <section className="space-y-4">
      {header}

      {students.length > 0 && (
        <StudentSwitcher
          contactName={mainInfo.fullName}
          students={students}
          activeId={activeStudent?.id}
          onSelect={goToStudent}
        />
      )}

      <div className="grid items-start gap-4 lg:grid-cols-[19rem_minmax(0,1fr)]">
        <aside className="overflow-hidden rounded-xl border border-border bg-card shadow-sm">
          <IdentityCard info={mainInfo} studentsCount={students.length} />
          {activeStudent && (
            <div className="border-t border-border p-4">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setEditingStudent(true)}
              >
                <UserPen aria-hidden="true" />
                {t('contacts.studentEdit.action', { name: activeStudent.name })}
              </Button>
            </div>
          )}
          {students.length === 0 && (
            <p className="border-t border-border p-4 text-xs leading-6 text-muted-foreground">
              <b className="font-semibold text-foreground">{t('contacts.profile.noStudents')}</b>{' '}
              {t('contacts.profile.noStudentsHint')}
            </p>
          )}
        </aside>

        <div
          key={activeStudent?.id ?? 'contact'}
          className="ui-fade-up min-w-0 overflow-hidden rounded-xl border border-border bg-card shadow-sm"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-3">
            <div
              role="tablist"
              aria-label={t('contacts.profile.sectionsLabel')}
              className="-mb-px flex gap-1 overflow-x-auto"
            >
              {tabs.map((tab) => {
                const selected = tab.key === activeTab?.key
                return (
                  <button
                    key={tab.key}
                    id={`profile-tab-${tab.key}`}
                    type="button"
                    role="tab"
                    aria-selected={selected}
                    aria-controls="contact-profile-panel"
                    onClick={() => selectTab(tab.key)}
                    className={`flex shrink-0 items-center gap-1.5 whitespace-nowrap border-b-2 px-2.5 py-3 text-sm transition-colors ${
                      selected
                        ? 'border-primary font-semibold text-foreground'
                        : 'border-transparent text-muted-foreground hover:text-foreground'
                    }`}
                  >
                    {t(`contacts.profile.tabs.${tab.key}`)}
                  </button>
                )
              })}
            </div>
            <div className="my-2 flex flex-wrap gap-2">
              {access.can('enrollments.create') && activeStudent && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => navigate(paths.studentSubscribe(activeStudent.id))}
                >
                  <BookPlus aria-hidden="true" />
                  {t('enrollments.title')}
                </Button>
              )}
              <Button
                type="button"
                variant={noteOpen ? 'outline' : 'default'}
                size="sm"
                onClick={() => (noteOpen ? closeNoteForm() : setNoteOpen(true))}
                aria-expanded={noteOpen}
                aria-controls={noteOpen ? 'customer-note-form' : undefined}
              >
                <StickyNote aria-hidden="true" />
                {noteOpen ? t('contacts.hideNote') : t('contacts.addNote')}
              </Button>
            </div>
          </div>

          {noteOpen && (
            <div id="customer-note-form" className="border-b border-border bg-muted/40 p-4">
              <NoteForm
                contactName={mainInfo.fullName}
                isPending={createNoteMutation.isPending}
                errorMessage={noteError}
                onSubmit={submitNote}
                onCancel={closeNoteForm}
              />
            </div>
          )}

          {activeTab?.perStudent && activeStudent && (
            <p className="border-b border-border px-4 py-2 text-xs text-muted-foreground">
              {t('contacts.profile.scopeNote', { name: activeStudent.name })}
            </p>
          )}

          <div
            id="contact-profile-panel"
            role="tabpanel"
            aria-labelledby={activeTab ? `profile-tab-${activeTab.key}` : undefined}
          >
            {activeTab ? (
              <ProfileTabPanel
                tab={activeTab.key}
                data={tabQuery.data}
                isLoading={tabQuery.isLoading}
                error={tabQuery.error}
                onRetry={() => void tabQuery.refetch()}
                contactName={mainInfo.fullName}
              />
            ) : (
              <p className="px-4 py-10 text-center text-sm text-muted-foreground">
                {t('contacts.profile.noTabs')}
              </p>
            )}
          </div>
        </div>
      </div>

      {editingStudent && activeStudent && (
        <StudentEditDialog
          studentId={activeStudent.id}
          currentName={activeStudent.name}
          onClose={() => setEditingStudent(false)}
        />
      )}
    </section>
  )
}

function StudentSwitcher({
  contactName,
  students,
  activeId,
  onSelect,
}: {
  contactName: string
  students: ContactStudent[]
  activeId?: string
  onSelect: (id: string) => void
}) {
  const { t } = useTranslation()

  const onKeyDown = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    let next: number | undefined
    // RTL: السهم لليسار يتقدّم بصرياً
    if (event.key === 'ArrowLeft') next = (index + 1) % students.length
    if (event.key === 'ArrowRight') next = (index - 1 + students.length) % students.length
    if (next === undefined) return
    event.preventDefault()
    onSelect(students[next].id)
  }

  return (
    <div className="rounded-xl border border-border bg-card p-4 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm font-semibold" dir="auto">
          {contactName}{' '}
          <span className="text-xs font-normal text-muted-foreground">
            {t('contacts.profile.studentsCount', { count: students.length })}
          </span>
        </p>
        {students.length > 1 && (
          <p className="text-xs text-muted-foreground">{t('contacts.profile.familyHint')}</p>
        )}
      </div>
      <ul role="tablist" aria-label={t('contacts.profile.students')} className="ws-tree">
        {students.map((student, index) => {
          const selected = student.id === activeId
          return (
            <li key={student.id}>
              <button
                type="button"
                role="tab"
                aria-selected={selected}
                tabIndex={selected ? 0 : -1}
                onClick={() => !selected && onSelect(student.id)}
                onKeyDown={(event) => onKeyDown(event, index)}
                className={`flex min-w-44 items-center gap-2.5 rounded-lg border px-3 py-2 text-start transition-colors ${
                  selected
                    ? 'border-primary/50 bg-primary/5 shadow-[0_0_0_3px] shadow-primary/10'
                    : 'border-border bg-card hover:bg-muted'
                }`}
              >
                <span
                  aria-hidden="true"
                  className={`grid size-7 shrink-0 place-items-center rounded-full text-xs font-bold ${
                    selected ? 'bg-primary text-primary-foreground' : 'bg-muted text-foreground/70'
                  }`}
                >
                  {student.name.trim().charAt(0) || '—'}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-semibold" dir="auto">
                    {student.name}
                  </span>
                  <span
                    className={`block text-xs ${selected ? 'text-primary' : 'text-muted-foreground'}`}
                  >
                    {selected ? t('contacts.profile.viewing') : ' '}
                  </span>
                </span>
              </button>
            </li>
          )
        })}
      </ul>
    </div>
  )
}

function IdentityCard({ info, studentsCount }: { info: ContactMainInfo; studentsCount: number }) {
  const { t } = useTranslation()
  return (
    <div className="p-4">
      <div className="flex items-center gap-3">
        <span
          aria-hidden="true"
          className="grid size-11 shrink-0 place-items-center rounded-full bg-primary/10 text-lg font-bold text-primary"
        >
          {info.fullName.trim().charAt(0) || '—'}
        </span>
        <div className="min-w-0">
          <h2 className="truncate text-lg font-bold leading-tight" dir="auto">
            {info.fullName}
          </h2>
          <p className="text-xs text-muted-foreground">{t('contacts.profile.contactHint')}</p>
        </div>
      </div>
      <dl className="mt-4 space-y-3">
        <DetailItem
          label={t('contacts.profile.students')}
          value={t('contacts.profile.studentsCount', { count: studentsCount })}
        />
        {info.phoneNumber && (
          <DetailItem label={t('contacts.profile.phone')} value={info.phoneNumber} ltr copyable />
        )}
        {info.createdByUserName && (
          <DetailItem label={t('contacts.profile.createdBy')} value={info.createdByUserName} />
        )}
      </dl>
    </div>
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
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="flex items-center gap-1.5">
        <span className="truncate text-sm font-medium" dir={ltr ? 'ltr' : 'auto'} title={value}>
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
