import { useMemo, useState, type FormEvent } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Check, Info, Search, StickyNote, Upload, UsersRound, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Select, type SelectOption } from '@/components/ui/select'
import { PageHeader } from '@/components/common/PageHeader'
import { EmptyState } from '@/components/common/EmptyState'
import { ErrorState } from '@/components/common/ErrorState'
import { TableSkeleton } from '@/components/common/TableSkeleton'
import { Pagination } from '@/components/common/Pagination'
import { paths } from '@/app/router/paths'
import { usePersistedSearchParams, toSearchParams } from '@/hooks/usePersistedSearchParams'
import { useAccess } from '@/permissions/useAccess'
import { useAuthStore } from '@/stores/auth.store'
import { useContactLookups } from '@/features/lookups'
import type { TaskCreateState } from '@/features/tasks'
import { useContacts } from '../api/contacts.queries'
import { LEAD_STATUS_OPTIONS } from '../leadStatuses'
import type { Contact, ContactFilters } from '../types'

interface DraftFilters {
  contactName: string
  studentName: string
  phoneNumber: string
  campaignId: string
  trackId: string
  leadStatus: string
  tagIds: string[]
}

const EMPTY_DRAFT: DraftFilters = {
  contactName: '',
  studentName: '',
  phoneNumber: '',
  campaignId: '',
  trackId: '',
  leadStatus: '',
  tagIds: [],
}

// الفلاتر المطبقة ورقم الصفحة تعيش في الرابط، فتبقى عند الرجوع من صفحة أخرى
function filtersFromParams(params: URLSearchParams): ContactFilters {
  const page = Number(params.get('page'))
  const lead = params.get('lead')
  const tags = params.get('tags')?.split(',').filter(Boolean)
  return {
    pageNumber: Number.isInteger(page) && page > 1 ? page : 1,
    contactName: params.get('contact') || undefined,
    studentName: params.get('student') || undefined,
    phoneNumber: params.get('phone') || undefined,
    campaignId: params.get('campaign') || undefined,
    trackId: params.get('track') || undefined,
    leadStatus: lead && !Number.isNaN(Number(lead)) ? Number(lead) : undefined,
    tagIds: tags?.length ? tags : undefined,
  }
}

function paramsFromFilters(filters: ContactFilters) {
  return toSearchParams({
    contact: filters.contactName,
    student: filters.studentName,
    phone: filters.phoneNumber,
    campaign: filters.campaignId,
    track: filters.trackId,
    lead: filters.leadStatus,
    tags: filters.tagIds?.join(','),
    page: filters.pageNumber > 1 ? filters.pageNumber : undefined,
  })
}

function draftFromFilters(filters: ContactFilters): DraftFilters {
  return {
    contactName: filters.contactName ?? '',
    studentName: filters.studentName ?? '',
    phoneNumber: filters.phoneNumber ?? '',
    campaignId: filters.campaignId ?? '',
    trackId: filters.trackId ?? '',
    leadStatus: filters.leadStatus === undefined ? '' : String(filters.leadStatus),
    tagIds: filters.tagIds ?? [],
  }
}

export function ContactsPage() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const access = useAccess()
  const canFilter = access.can('contacts.filter')
  const [searchParams] = useSearchParams()
  // بعد الاستيراد نعود لصفحة العملاء مع تصفية الحملة تلقائياً
  const initialCampaignId = searchParams.get('campaignId') ?? ''

  // مفتاح لكل مستخدم: من يسجّل الدخول بعد غيره في نفس التبويب لا يرث فلاتره
  const userId = useAuthStore((state) => state.user?.id) ?? ''
  const [params, setParams] = usePersistedSearchParams(`contacts:${userId}`)
  const filters = useMemo(() => filtersFromParams(params), [params])
  const setFilters = (next: ContactFilters | ((current: ContactFilters) => ContactFilters)) =>
    setParams(paramsFromFilters(typeof next === 'function' ? next(filters) : next))

  // المسودة تتبع الرابط: عند الرجوع للصفحة تُعبّأ الحقول بالفلاتر المطبقة
  const paramsKey = params.toString()
  const [draft, setDraft] = useState<DraftFilters>(() => draftFromFilters(filters))
  const [syncedKey, setSyncedKey] = useState(paramsKey)
  if (syncedKey !== paramsKey) {
    setSyncedKey(paramsKey)
    setDraft(draftFromFilters(filters))
  }
  // نحفظ العميل كاملاً (مع طلابه) لأن إنشاء المهمة يحتاج معرّفات الطلاب، والتحديد يبقى عبر الصفحات
  const [selected, setSelected] = useState<Map<string, Contact>>(new Map())
  const [tagQuery, setTagQuery] = useState('')

  const lookupsQuery = useContactLookups()
  const contactsQuery = useContacts(filters)

  const tags = lookupsQuery.data?.tags ?? []

  const toggleTag = (id: string) => {
    setDraft((current) => ({
      ...current,
      tagIds: current.tagIds.includes(id)
        ? current.tagIds.filter((tagId) => tagId !== id)
        : [...current.tagIds, id],
    }))
  }

  const selectedTagItems = draft.tagIds
    .map((id) => tags.find((tag) => String(tag.id) === id))
    .filter((tag): tag is NonNullable<typeof tag> => Boolean(tag))

  const normalizedTagQuery = tagQuery.trim().toLocaleLowerCase()
  const visibleTags = normalizedTagQuery
    ? tags.filter((tag) => tag.name.toLocaleLowerCase().includes(normalizedTagQuery))
    : tags

  const pageItems = contactsQuery.data?.items ?? []
  const pageIds = pageItems.map((contact) => contact.id)
  const selectedOnPage = pageIds.filter((id) => selected.has(id)).length
  const allOnPageSelected = pageIds.length > 0 && selectedOnPage === pageIds.length
  const someOnPageSelected = selectedOnPage > 0 && !allOnPageSelected

  const toggleOne = (contact: Contact) => {
    setSelected((current) => {
      const next = new Map(current)
      if (next.has(contact.id)) next.delete(contact.id)
      else next.set(contact.id, contact)
      return next
    })
  }

  // تحديد/إلغاء تحديد كل المعروضين في الصفحة الحالية
  const toggleAllOnPage = () => {
    setSelected((current) => {
      const next = new Map(current)
      if (allOnPageSelected) pageIds.forEach((id) => next.delete(id))
      else pageItems.forEach((contact) => next.set(contact.id, contact))
      return next
    })
  }

  const clearSelection = () => setSelected(new Map())

  // حالة العميل مرتبطة بالحملة، فإنشاء مهمة للمحددين يتطلب حملة مطبقة في الفلتر
  const appliedCampaign = filters.campaignId
    ? lookupsQuery.data?.campaigns?.find((campaign) => String(campaign.id) === filters.campaignId)
    : undefined

  // تواصل/متابعة/تثبيت/تسكين: ننقل الحملة والعملاء المحددين وطلابهم إلى صفحة إنشاء المهمة
  const createTaskForSelected = () => {
    if (!appliedCampaign) return
    const state: TaskCreateState = {
      campaign: { id: String(appliedCampaign.id), name: appliedCampaign.name },
      customers: [...selected.values()].map((contact) => ({
        id: contact.id,
        name: contact.name,
        students: contact.students,
      })),
    }
    navigate(paths.taskNew, { state })
  }

  const openNoteFor = (studentId: string) => {
    void navigate({ pathname: paths.studentProfile(studentId), search: '?note=1' })
  }

  const trackOptions: SelectOption[] = [
    { value: '', label: t('contacts.allTracks') },
    ...(lookupsQuery.data?.tracks ?? []).map((track) => ({
      value: String(track.id),
      label: track.name,
    })),
  ]

  const campaignOptions: SelectOption[] = [
    { value: '', label: t('contacts.allCampaigns') },
    ...(lookupsQuery.data?.campaigns ?? []).map((campaign) => ({
      value: String(campaign.id),
      label: campaign.name,
    })),
  ]

  // حالات العميل enum ثابتة (لا تُجلب من الـ API)
  const leadStatusOptions: SelectOption[] = [
    { value: '', label: t('contacts.allLeadStatuses') },
    ...LEAD_STATUS_OPTIONS,
  ]

  const applyFilters = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setSelected(new Map())
    setFilters({
      pageNumber: 1,
      contactName: draft.contactName.trim() || undefined,
      studentName: draft.studentName.trim() || undefined,
      phoneNumber: draft.phoneNumber.trim() || undefined,
      campaignId: draft.campaignId || undefined,
      trackId: draft.trackId || undefined,
      leadStatus: draft.leadStatus ? Number(draft.leadStatus) : undefined,
      tagIds: draft.tagIds.length > 0 ? draft.tagIds : undefined,
    })
  }

  const clearFilters = () => {
    setDraft(EMPTY_DRAFT)
    setSelected(new Map())
    setFilters({ pageNumber: 1 })
    setTagQuery('')
  }

  const hasFilters = Boolean(
    filters.contactName ||
    filters.studentName ||
    filters.phoneNumber ||
    filters.campaignId ||
    filters.trackId ||
    filters.leadStatus !== undefined ||
    filters.tagIds?.length,
  )
  const pageNumber = filters.pageNumber
  const page = contactsQuery.data?.page

  return (
    <section className="space-y-5">
      <PageHeader
        breadcrumb={t('contacts.breadcrumb')}
        title={t('contacts.title')}
        description={t('contacts.subtitle')}
        actions={
          access.can('contacts.import') ? (
            <Link
              to={paths.clientsImport}
              className="inline-flex h-9 items-center gap-2 rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
            >
              <Upload aria-hidden="true" className="size-4" />
              {t('contacts.importAction')}
            </Link>
          ) : null
        }
      />

      <div className="flex items-start gap-3 rounded-lg border border-s-4 border-sky-200 bg-sky-50 px-4 py-3 text-sm text-sky-900">
        <Info aria-hidden="true" className="mt-0.5 size-[18px] shrink-0" />
        <p className="leading-6">{t('contacts.dataScopeNote')}</p>
      </div>

      {canFilter && (
        <form
          noValidate
          onSubmit={applyFilters}
          aria-label={t('contacts.filters')}
          className="overflow-hidden rounded-lg border border-slate-200 bg-white shadow-sm"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-4 py-3 sm:px-5">
            <h2 className="text-sm font-semibold text-slate-800">{t('contacts.filters')}</h2>
            {hasFilters && (
              <button
                type="button"
                onClick={clearFilters}
                className="rounded-md text-xs font-medium text-teal-700 underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600/30"
              >
                {t('contacts.clearFilters')}
              </button>
            )}
          </div>

          <div className="grid gap-3 p-4 sm:grid-cols-2 xl:grid-cols-3 sm:p-5">
            <TextField
              label={t('contacts.contactName')}
              value={draft.contactName}
              onChange={(contactName) => setDraft((current) => ({ ...current, contactName }))}
            />
            <TextField
              label={t('contacts.studentName')}
              value={draft.studentName}
              onChange={(studentName) => setDraft((current) => ({ ...current, studentName }))}
            />
            <TextField
              label={t('contacts.phoneNumber')}
              value={draft.phoneNumber}
              onChange={(phoneNumber) => setDraft((current) => ({ ...current, phoneNumber }))}
              dir="ltr"
            />
            <SelectField
              label={t('contacts.campaign')}
              value={draft.campaignId}
              options={campaignOptions}
              disabled={lookupsQuery.isLoading || lookupsQuery.isError}
              onChange={(campaignId) => setDraft((current) => ({ ...current, campaignId }))}
            />
            <SelectField
              label={t('contacts.track')}
              value={draft.trackId}
              options={trackOptions}
              disabled={lookupsQuery.isLoading || lookupsQuery.isError}
              onChange={(trackId) => setDraft((current) => ({ ...current, trackId }))}
            />
            <SelectField
              label={t('contacts.leadStatus')}
              value={draft.leadStatus}
              options={leadStatusOptions}
              onChange={(leadStatus) => setDraft((current) => ({ ...current, leadStatus }))}
            />

            {tags.length > 0 && (
              <div className="rounded-lg border border-slate-200 bg-slate-50/50 p-3.5 sm:col-span-2 sm:p-4 xl:col-span-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold text-slate-700">
                      {t('contacts.tags')}
                    </span>
                    {draft.tagIds.length > 0 && (
                      <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-teal-600 px-1.5 text-[11px] font-semibold leading-none text-white">
                        {draft.tagIds.length}
                      </span>
                    )}
                  </div>
                  {draft.tagIds.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setDraft((current) => ({ ...current, tagIds: [] }))}
                      className="text-xs font-medium text-teal-700 underline-offset-2 hover:text-teal-800 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 focus-visible:ring-offset-2"
                    >
                      {t('contacts.clearTags')}
                    </button>
                  )}
                </div>

                <p className="mt-1 text-xs leading-5 text-slate-500">{t('contacts.tagsHint')}</p>

                {selectedTagItems.length > 0 && (
                  <div className="mt-3">
                    <p className="mb-1.5 text-[11px] font-medium text-slate-500">
                      {t('contacts.selectedTagsLabel')}
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {selectedTagItems.map((tag) => (
                        <button
                          key={tag.id}
                          type="button"
                          onClick={() => toggleTag(String(tag.id))}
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

                {tags.length > 8 && (
                  <div className="mt-3">
                    <label className="sr-only" htmlFor="contacts-tag-search">
                      {t('contacts.searchTags')}
                    </label>
                    <div className="relative">
                      <Search
                        aria-hidden="true"
                        className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-slate-400"
                      />
                      <Input
                        id="contacts-tag-search"
                        value={tagQuery}
                        onChange={(event) => setTagQuery(event.target.value)}
                        placeholder={t('contacts.searchTags')}
                        className="h-9 bg-white ps-9 text-sm"
                      />
                    </div>
                  </div>
                )}

                <div
                  className="mt-3 flex max-h-48 flex-wrap gap-2 overflow-y-auto pe-1"
                  role="group"
                  aria-label={t('contacts.tags')}
                >
                  {visibleTags.length === 0 ? (
                    <p className="py-2 text-sm text-slate-500">{t('contacts.noTagsMatch')}</p>
                  ) : (
                    visibleTags.map((tag) => {
                      const active = draft.tagIds.includes(String(tag.id))
                      return (
                        <button
                          key={tag.id}
                          type="button"
                          aria-pressed={active}
                          onClick={() => toggleTag(String(tag.id))}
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
                    })
                  )}
                </div>
              </div>
            )}
          </div>

          {lookupsQuery.isError && (
            <p role="alert" className="px-4 pb-3 text-sm text-destructive sm:px-5">
              {t('contacts.lookupsError')}
            </p>
          )}

          <div className="flex flex-wrap items-center justify-end gap-2 border-t border-slate-100 px-4 py-3 sm:px-5">
            <Button type="submit" size="sm">
              <Search aria-hidden="true" />
              {t('actions.search')}
            </Button>
            <Button type="button" variant="outline" size="sm" onClick={clearFilters}>
              {t('contacts.clearFilters')}
            </Button>
          </div>
        </form>
      )}

      <section className="overflow-hidden rounded-lg border border-slate-200 bg-white shadow-sm">
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-4 py-4 sm:px-5">
          <div>
            <h2 className="text-base font-semibold text-slate-900">{t('contacts.results')}</h2>
            <p className="mt-1 text-xs leading-6 text-slate-500">
              {t('contacts.resultsDescription')}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {pageItems.length > 0 && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={toggleAllOnPage}
                className="text-teal-800 hover:bg-teal-50"
              >
                {allOnPageSelected ? t('contacts.unselectAllPage') : t('contacts.selectAllPage')}
              </Button>
            )}
            {contactsQuery.data && (
              <Badge variant="neutral">
                {t('contacts.pageCount', { count: contactsQuery.data.items.length })}
              </Badge>
            )}
          </div>
        </header>

        {selected.size > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 bg-teal-50/50 px-4 py-3 sm:px-5">
            <div>
              <p className="text-sm font-medium text-teal-900">
                {t('contacts.selectedCount', { count: selected.size })}
              </p>
              {access.isManager && !appliedCampaign && (
                <p id="create-task-needs-campaign" className="mt-1 text-xs text-amber-700">
                  {t('contacts.createTaskNeedsCampaign')}
                </p>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <span className="hidden text-xs text-teal-800/80 sm:block">
                {t('contacts.selectionHint')}
              </span>
              {access.isManager && (
                // الزر المعطّل لا يستقبل مرور الفأرة في بعض المتصفحات، فالتلميح على الغلاف
                <span title={appliedCampaign ? undefined : t('contacts.createTaskNeedsCampaign')}>
                  <Button
                    type="button"
                    size="sm"
                    onClick={createTaskForSelected}
                    disabled={!appliedCampaign}
                    aria-describedby={appliedCampaign ? undefined : 'create-task-needs-campaign'}
                  >
                    <ListPlus aria-hidden="true" />
                    {t('contacts.createTaskForSelected')}
                  </Button>
                </span>
              )}
              <Button type="button" variant="outline" size="sm" onClick={clearSelection}>
                {t('contacts.clearSelection')}
              </Button>
            </div>
          </div>
        )}

        {contactsQuery.isLoading ? (
          <TableSkeleton rows={6} columns={5} />
        ) : contactsQuery.isError ? (
          <ErrorState
            error={contactsQuery.error}
            onRetry={() => void contactsQuery.refetch()}
            isRetrying={contactsQuery.isFetching}
          />
        ) : !contactsQuery.data?.items.length ? (
          <EmptyState
            icon={UsersRound}
            title={hasFilters ? t('contacts.emptyFiltered') : t('contacts.empty')}
            description={hasFilters ? t('contacts.emptyFilteredHint') : t('contacts.emptyHint')}
            action={
              pageNumber > 1 || hasFilters ? (
                <div className="flex flex-wrap justify-center gap-2">
                  {pageNumber > 1 && (
                    <Button
                      type="button"
                      size="sm"
                      onClick={() =>
                        setFilters((current) => ({
                          ...current,
                          pageNumber: Math.max(1, current.pageNumber - 1),
                        }))
                      }
                    >
                      {t('pagination.previous')}
                    </Button>
                  )}
                  {hasFilters && (
                    <Button type="button" variant="outline" size="sm" onClick={clearFilters}>
                      {t('contacts.clearFilters')}
                    </Button>
                  )}
                </div>
              ) : null
            }
          />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[760px] text-start text-sm">
                <thead className="bg-slate-50 text-xs font-medium text-slate-500">
                  <tr>
                    <th scope="col" className="w-12 px-4 py-2.5">
                      <input
                        type="checkbox"
                        checked={allOnPageSelected}
                        ref={(element) => {
                          if (element) element.indeterminate = someOnPageSelected
                        }}
                        onChange={toggleAllOnPage}
                        aria-label={t('contacts.selectAllPage')}
                        className="size-4 cursor-pointer rounded border-slate-300 accent-teal-700"
                      />
                    </th>
                    <th scope="col" className="px-4 py-2.5 text-start">
                      {t('contacts.contactName')}
                    </th>
                    <th scope="col" className="px-4 py-2.5 text-start">
                      {t('contacts.students')}
                    </th>
                    <th scope="col" className="px-4 py-2.5 text-start">
                      {t('contacts.studentsCountLabel')}
                    </th>
                    <th scope="col" className="px-4 py-3 text-start">
                      {t('contacts.actions')}
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {pageItems.map((contact) => (
                    <ContactRow
                      key={contact.id}
                      contact={contact}
                      selected={selected.has(contact.id)}
                      onToggle={() => toggleOne(contact)}
                      onOpenNote={
                        contact.students[0]
                          ? () => openNoteFor(contact.students[0].id)
                          : undefined
                      }
                    />
                  ))}
                </tbody>
              </table>
            </div>

            <Pagination
              pageNumber={pageNumber}
              hasNextPage={Boolean(page?.hasNextPage)}
              isFetching={contactsQuery.isFetching}
              onPrevious={() =>
                setFilters((current) => ({
                  ...current,
                  pageNumber: Math.max(1, current.pageNumber - 1),
                }))
              }
              onNext={() =>
                setFilters((current) => ({ ...current, pageNumber: current.pageNumber + 1 }))
              }
            />
          </>
        )}
      </section>
    </section>
  )
}

function ContactRow({
  contact,
  selected,
  onToggle,
  onOpenNote,
}: {
  contact: Contact
  selected: boolean
  onToggle: () => void
  onOpenNote?: () => void
}) {
  const { t } = useTranslation()
  const displayName = contact.name?.trim() || t('contacts.unnamedContact')
  const firstStudent = contact.students[0]
  const rowClassName = `align-top transition-colors ${
    selected ? 'bg-teal-50/60' : 'hover:bg-teal-50/40'
  }`

  return (
    <tr className={rowClassName}>
      <td className="px-4 py-3">
        <input
          type="checkbox"
          checked={selected}
          onChange={onToggle}
          aria-label={t('contacts.selectRow', { name: displayName })}
          className="mt-0.5 size-4 cursor-pointer rounded border-slate-300 accent-teal-700"
        />
      </td>
      <td className="px-4 py-3">
        {firstStudent ? (
          <Link
            to={paths.studentProfile(firstStudent.id)}
            dir="auto"
            className="font-medium text-slate-800 hover:text-primary hover:underline"
          >
            {displayName}
          </Link>
        ) : (
          <span dir="auto" className="font-medium text-slate-800">
            {displayName}
          </span>
        )}
        <p className="mt-1 text-xs text-slate-400">{t('contacts.parentAccount')}</p>
      </td>
      <td className="px-4 py-2.5">
        {contact.students.length === 0 ? (
          <span className="text-xs text-slate-400">{t('contacts.noStudents')}</span>
        ) : (
          <ul className="flex flex-wrap gap-1.5">
            {contact.students.map((student) => (
              <li key={student.id}>
                <Link
                  to={paths.studentProfile(student.id)}
                  className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs text-slate-700 transition-colors hover:border-primary/40 hover:bg-teal-50/60 hover:text-teal-900"
                  dir="auto"
                  title={t('contacts.profile.openProfile')}
                >
                  {student.name?.trim() || '—'}
                </Link>
              </li>
            ))}
          </ul>
        )}
      </td>
      <td className="px-4 py-2.5">
        <Badge variant={contact.students.length > 0 ? 'info' : 'neutral'}>
          {contact.students.length}
        </Badge>
      </td>
      <td className="px-4 py-3">
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={onOpenNote}
          disabled={!onOpenNote}
          title={onOpenNote ? undefined : t('contacts.profile.noteNeedsStudent')}
          className="text-teal-800 hover:bg-teal-50"
        >
          <StickyNote aria-hidden="true" />
          {t('contacts.addNote')}
        </Button>
      </td>
    </tr>
  )
}

function TextField({
  label,
  value,
  onChange,
  dir,
}: {
  label: string
  value: string
  onChange: (value: string) => void
  dir?: 'ltr' | 'rtl'
}) {
  return (
    <label className="space-y-1.5 text-xs font-semibold text-slate-600">
      <span>{label}</span>
      <Input dir={dir} value={value} onChange={(event) => onChange(event.target.value)} />
    </label>
  )
}

function SelectField({
  label,
  value,
  options,
  disabled,
  onChange,
}: {
  label: string
  value: string
  options: SelectOption[]
  disabled?: boolean
  onChange: (value: string) => void
}) {
  return (
    <label className="space-y-1.5 text-xs font-semibold text-slate-600">
      <span>{label}</span>
      <Select value={value} onValueChange={onChange} options={options} disabled={disabled} />
    </label>
  )
}
