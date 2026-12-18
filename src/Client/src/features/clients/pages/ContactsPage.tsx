import { useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import {
  BriefcaseBusiness,
  Check,
  Info,
  ListPlus,
  Search,
  StickyNote,
  Upload,
  UsersRound,
} from 'lucide-react'
import { Button, buttonVariants } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select, type SelectOption } from '@/components/ui/select'
import { PageHeader } from '@/components/common/PageHeader'
import { EmptyState } from '@/components/common/EmptyState'
import { ErrorState } from '@/components/common/ErrorState'
import { TableSkeleton } from '@/components/common/TableSkeleton'
import { Pagination } from '@/components/common/Pagination'
import {
  FilterChips,
  FilterField,
  FilterPopover,
  ListCard,
  ListToolbar,
  SelectionBar,
  ToolbarSearch,
  type ActiveFilter,
} from '@/components/common/ListToolbar'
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

  const applyFilters = () => {
    setSelected(new Map())
    setFilters((current) => ({
      ...current,
      pageNumber: 1,
      studentName: draft.studentName.trim() || undefined,
      phoneNumber: draft.phoneNumber.trim() || undefined,
      trackId: draft.trackId || undefined,
      leadStatus: draft.leadStatus ? Number(draft.leadStatus) : undefined,
      tagIds: draft.tagIds.length > 0 ? draft.tagIds : undefined,
    }))
  }

  const patchFilters = (patch: Partial<ContactFilters>) => {
    setSelected(new Map())
    setFilters((current) => ({ ...current, ...patch, pageNumber: 1 }))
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
  const panelCount = [
    filters.studentName,
    filters.phoneNumber,
    filters.trackId,
    filters.leadStatus !== undefined ? 'x' : undefined,
    filters.tagIds?.length ? 'x' : undefined,
  ].filter(Boolean).length

  const labelOf = (options: SelectOption[], value: string | undefined) =>
    options.find((option) => option.value === value)?.label ?? value ?? ''

  const activeFilters: ActiveFilter[] = [
    filters.contactName && {
      id: 'contact',
      label: t('contacts.contactName'),
      value: filters.contactName,
      onRemove: () => patchFilters({ contactName: undefined }),
    },
    filters.campaignId && {
      id: 'campaign',
      label: t('contacts.campaign'),
      value: labelOf(campaignOptions, filters.campaignId),
      onRemove: () => patchFilters({ campaignId: undefined }),
    },
    filters.studentName && {
      id: 'student',
      label: t('contacts.studentName'),
      value: filters.studentName,
      onRemove: () => patchFilters({ studentName: undefined }),
    },
    filters.phoneNumber && {
      id: 'phone',
      label: t('contacts.phoneNumber'),
      value: filters.phoneNumber,
      onRemove: () => patchFilters({ phoneNumber: undefined }),
    },
    filters.trackId && {
      id: 'track',
      label: t('contacts.track'),
      value: labelOf(trackOptions, filters.trackId),
      onRemove: () => patchFilters({ trackId: undefined }),
    },
    filters.leadStatus !== undefined && {
      id: 'lead',
      label: t('contacts.leadStatus'),
      value: labelOf(leadStatusOptions, String(filters.leadStatus)),
      onRemove: () => patchFilters({ leadStatus: undefined }),
    },
    filters.tagIds?.length && {
      id: 'tags',
      label: t('contacts.tags'),
      value: filters.tagIds
        .map((id) => tags.find((tag) => String(tag.id) === id)?.name ?? id)
        .join('، '),
      onRemove: () => patchFilters({ tagIds: undefined }),
    },
  ].filter((item): item is ActiveFilter => Boolean(item))

  const pageNumber = filters.pageNumber
  const page = contactsQuery.data?.page

  return (
    <section className="space-y-4">
      <PageHeader
        icon={BriefcaseBusiness}
        breadcrumb={t('contacts.breadcrumb')}
        title={t('contacts.title')}
        description={t('contacts.subtitle')}
        actions={
          access.can('contacts.import') ? (
            <Link to={paths.clientsImport} className={buttonVariants()}>
              <Upload aria-hidden="true" />
              {t('contacts.importAction')}
            </Link>
          ) : null
        }
      />

      <ListCard>
        <ListToolbar
          end={
            <>
              {contactsQuery.data && (
                <span className="text-xs text-muted-foreground">
                  {t('contacts.pageCount', { count: contactsQuery.data.items.length })}
                </span>
              )}
              <span
                title={t('contacts.dataScopeNote')}
                className="grid size-7 place-items-center rounded-md text-muted-foreground"
              >
                <Info aria-hidden="true" className="size-4" />
                <span className="sr-only">{t('contacts.dataScopeNote')}</span>
              </span>
            </>
          }
        >
          {canFilter ? (
            <>
              <ToolbarSearch
                value={filters.contactName ?? ''}
                onChange={(contactName) => patchFilters({ contactName: contactName || undefined })}
                placeholder={t('contacts.searchPlaceholder')}
              />
              <Select
                value={filters.campaignId ?? ''}
                onValueChange={(campaignId) =>
                  patchFilters({ campaignId: campaignId || undefined })
                }
                options={campaignOptions}
                disabled={lookupsQuery.isLoading || lookupsQuery.isError}
                aria-label={t('contacts.campaign')}
                className="h-8 w-full text-[13px] sm:w-52"
              />
              <FilterPopover
                count={panelCount}
                onApply={applyFilters}
                onClear={clearFilters}
                onOpenChange={(open) => {
                  if (open) setDraft(draftFromFilters(filters))
                }}
              >
                <FilterField label={t('contacts.studentName')}>
                  <Input
                    value={draft.studentName}
                    onChange={(event) =>
                      setDraft((current) => ({ ...current, studentName: event.target.value }))
                    }
                    className="h-8 text-[13px]"
                  />
                </FilterField>
                <FilterField label={t('contacts.phoneNumber')}>
                  <Input
                    dir="ltr"
                    value={draft.phoneNumber}
                    onChange={(event) =>
                      setDraft((current) => ({ ...current, phoneNumber: event.target.value }))
                    }
                    className="h-8 text-[13px]"
                  />
                </FilterField>
                <div className="grid gap-3 sm:grid-cols-2">
                  <FilterField label={t('contacts.track')}>
                    <Select
                      value={draft.trackId}
                      onValueChange={(trackId) => setDraft((current) => ({ ...current, trackId }))}
                      options={trackOptions}
                      disabled={lookupsQuery.isLoading || lookupsQuery.isError}
                      className="h-8 text-[13px]"
                    />
                  </FilterField>
                  <FilterField label={t('contacts.leadStatus')}>
                    <Select
                      value={draft.leadStatus}
                      onValueChange={(leadStatus) =>
                        setDraft((current) => ({ ...current, leadStatus }))
                      }
                      options={leadStatusOptions}
                      className="h-8 text-[13px]"
                    />
                  </FilterField>
                </div>

                {tags.length > 0 && (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-medium text-muted-foreground">
                        {t('contacts.tags')}
                        {draft.tagIds.length > 0 && ` (${draft.tagIds.length})`}
                      </span>
                      {draft.tagIds.length > 0 && (
                        <button
                          type="button"
                          onClick={() => setDraft((current) => ({ ...current, tagIds: [] }))}
                          className="text-xs font-medium text-primary hover:underline"
                        >
                          {t('contacts.clearTags')}
                        </button>
                      )}
                    </div>
                    {tags.length > 8 && (
                      <div className="relative">
                        <Search
                          aria-hidden="true"
                          className="pointer-events-none absolute start-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground"
                        />
                        <Input
                          value={tagQuery}
                          onChange={(event) => setTagQuery(event.target.value)}
                          placeholder={t('contacts.searchTags')}
                          aria-label={t('contacts.searchTags')}
                          className="h-8 ps-8 text-[13px]"
                        />
                      </div>
                    )}
                    <div
                      className="flex max-h-40 flex-wrap gap-1.5 overflow-y-auto"
                      role="group"
                      aria-label={t('contacts.tags')}
                    >
                      {visibleTags.length === 0 ? (
                        <p className="py-1 text-xs text-muted-foreground">
                          {t('contacts.noTagsMatch')}
                        </p>
                      ) : (
                        visibleTags.map((tag) => {
                          const active = draft.tagIds.includes(String(tag.id))
                          return (
                            <button
                              key={tag.id}
                              type="button"
                              aria-pressed={active}
                              onClick={() => toggleTag(String(tag.id))}
                              className={`inline-flex h-6 max-w-full items-center gap-1 rounded-md border px-2 text-xs transition-colors ${
                                active
                                  ? 'border-primary/50 bg-primary/10 font-medium text-primary'
                                  : 'border-border text-foreground/75 hover:bg-muted'
                              }`}
                            >
                              {active && <Check aria-hidden="true" className="size-3" />}
                              <span className="max-w-36 truncate">{tag.name}</span>
                            </button>
                          )
                        })
                      )}
                    </div>
                  </div>
                )}
                {lookupsQuery.isError && (
                  <p role="alert" className="text-xs text-destructive">
                    {t('contacts.lookupsError')}
                  </p>
                )}
              </FilterPopover>
            </>
          ) : (
            <h2 className="px-1 text-[13px] font-semibold">{t('contacts.results')}</h2>
          )}
        </ListToolbar>

        <FilterChips filters={activeFilters} onClearAll={clearFilters} />

        {selected.size > 0 && (
          <SelectionBar count={t('contacts.selectedCount', { count: selected.size })}>
            {access.isManager && !appliedCampaign && (
              <span id="create-task-needs-campaign" className="text-xs text-amber-700">
                {t('contacts.createTaskNeedsCampaign')}
              </span>
            )}
            {access.isManager && (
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
          </SelectionBar>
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
            <div
              className={`overflow-x-auto transition-opacity ${contactsQuery.isFetching ? 'opacity-60' : ''}`}
            >
              <table className="ws-table min-w-[760px]">
                <thead>
                  <tr>
                    <th scope="col" className="ws-check">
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
                    <th scope="col">{t('contacts.contactName')}</th>
                    <th scope="col">{t('contacts.students')}</th>
                    <th scope="col" className="w-24">
                      {t('contacts.studentsCountLabel')}
                    </th>
                    <th scope="col" className="w-36">
                      {t('contacts.actions')}
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {pageItems.map((contact) => (
                    <ContactRow
                      key={contact.id}
                      contact={contact}
                      selected={selected.has(contact.id)}
                      onToggle={() => toggleOne(contact)}
                      onOpenNote={
                        contact.students[0] ? () => openNoteFor(contact.students[0].id) : undefined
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
      </ListCard>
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

  return (
    <tr data-selected={selected}>
      <td className="ws-check">
        <input
          type="checkbox"
          checked={selected}
          onChange={onToggle}
          aria-label={t('contacts.selectRow', { name: displayName })}
          className="size-4 cursor-pointer rounded border-slate-300 accent-teal-700"
        />
      </td>
      <td>
        <div className="flex items-center gap-2.5">
          <span className="grid size-6 shrink-0 place-items-center rounded-full bg-muted text-[11px] font-bold text-foreground/70">
            {displayName.charAt(0)}
          </span>
          <div className="min-w-0">
            {firstStudent ? (
              <Link
                to={paths.studentProfile(firstStudent.id)}
                dir="auto"
                className="font-semibold text-foreground hover:text-primary hover:underline"
              >
                {displayName}
              </Link>
            ) : (
              <span dir="auto" className="font-semibold text-foreground">
                {displayName}
              </span>
            )}
            <p className="text-[11px] text-muted-foreground">{t('contacts.parentAccount')}</p>
          </div>
        </div>
      </td>
      <td>
        {contact.students.length === 0 ? (
          <span className="text-xs text-muted-foreground">{t('contacts.noStudents')}</span>
        ) : (
          <ul className="flex flex-wrap gap-1">
            {contact.students.map((student) => (
              <li key={student.id}>
                <Link
                  to={paths.studentProfile(student.id)}
                  className="inline-flex h-6 items-center rounded-md border border-border bg-card px-2 text-xs text-foreground/80 transition-colors hover:border-primary/40 hover:text-primary"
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
      <td className="tabular-nums text-foreground/80">{contact.students.length}</td>
      <td>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={onOpenNote}
          disabled={!onOpenNote}
          title={onOpenNote ? undefined : t('contacts.profile.noteNeedsStudent')}
        >
          <StickyNote aria-hidden="true" />
          {t('contacts.addNote')}
        </Button>
      </td>
    </tr>
  )
}
