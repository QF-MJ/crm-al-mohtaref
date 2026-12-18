import { useMemo, useState, type FormEvent, type ReactNode } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import type { OnChangeFn, RowSelectionState } from '@tanstack/react-table'
import {
  Check,
  GraduationCap,
  Info,
  ListPlus,
  SlidersHorizontal,
  StickyNote,
  Upload,
  UsersRound,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select, type SelectOption } from '@/components/ui/select'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { DataTable } from '@/components/data-table/DataTable'
import type { GridColumnDef } from '@/components/data-table/features'
import {
  BulkActionBar,
  DebouncedSearch,
  FilterChips,
  type ActiveFilter,
} from '@/components/data-table/parts'
import { PageHeader } from '@/components/common/PageHeader'
import { EmptyState } from '@/components/common/EmptyState'
import { ErrorState } from '@/components/common/ErrorState'
import { TableSkeleton } from '@/components/common/TableSkeleton'
import { Pagination } from '@/components/common/Pagination'
import { paths } from '@/app/router/paths'
import { usePersistedSearchParams, toSearchParams } from '@/hooks/usePersistedSearchParams'
import { cn, initials } from '@/lib/utils'
import { useAccess } from '@/permissions/useAccess'
import { useAuthStore } from '@/stores/auth.store'
import { useContactLookups } from '@/features/lookups'
import type { TaskCreateState } from '@/features/tasks'
import { useContacts } from '../api/contacts.queries'
import { LEAD_STATUS_OPTIONS, leadStatusLabel } from '../leadStatuses'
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

// Applied filters and page live in the URL so they survive navigation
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
  const { t, i18n } = useTranslation()
  const isRtl = i18n.dir() === 'rtl'
  const navigate = useNavigate()
  const access = useAccess()
  const canFilter = access.can('contacts.filter')

  // Per-user key: whoever signs in next in this tab does not inherit filters
  const userId = useAuthStore((state) => state.user?.id) ?? ''
  const [params, setParams] = usePersistedSearchParams(`contacts:${userId}`)
  const filters = useMemo(() => filtersFromParams(params), [params])
  const setFilters = (next: ContactFilters | ((current: ContactFilters) => ContactFilters)) =>
    setParams(paramsFromFilters(typeof next === 'function' ? next(filters) : next))

  // Sheet draft follows the URL so returning to the page refills the fields
  const paramsKey = params.toString()
  const [draft, setDraft] = useState<DraftFilters>(() => draftFromFilters(filters))
  const [syncedKey, setSyncedKey] = useState(paramsKey)
  if (syncedKey !== paramsKey) {
    setSyncedKey(paramsKey)
    setDraft(draftFromFilters(filters))
  }
  const [filtersOpen, setFiltersOpen] = useState(false)
  // Full contacts (with students) are kept because task creation needs student ids
  const [selected, setSelected] = useState<Map<string, Contact>>(new Map())
  const [tagQuery, setTagQuery] = useState('')

  const lookupsQuery = useContactLookups()
  const contactsQuery = useContacts(filters)

  const tags = lookupsQuery.data?.tags ?? []
  const campaigns = lookupsQuery.data?.campaigns ?? []
  const tracks = lookupsQuery.data?.tracks ?? []
  const pageItems = useMemo(() => contactsQuery.data?.items ?? [], [contactsQuery.data])

  const applyFilters = (next: Partial<ContactFilters>) => {
    setSelected(new Map())
    setFilters((current) => ({ ...current, ...next, pageNumber: 1 }))
  }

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

  const rowSelection = useMemo<RowSelectionState>(
    () => Object.fromEntries([...selected.keys()].map((id) => [id, true])),
    [selected],
  )

  const onRowSelectionChange: OnChangeFn<RowSelectionState> = (updater) => {
    const next = typeof updater === 'function' ? updater(rowSelection) : updater
    setSelected((current) => {
      const map = new Map<string, Contact>()
      for (const [id, isSelected] of Object.entries(next)) {
        if (!isSelected) continue
        const contact = current.get(id) ?? pageItems.find((item) => item.id === id)
        if (contact) map.set(id, contact)
      }
      return map
    })
  }

  // Lead status depends on the campaign, so task creation needs an applied campaign
  const appliedCampaign = filters.campaignId
    ? campaigns.find((campaign) => String(campaign.id) === filters.campaignId)
    : undefined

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

  const campaignOptions: SelectOption[] = [
    { value: '', label: t('contacts.allCampaigns') },
    ...campaigns.map((campaign) => ({ value: String(campaign.id), label: campaign.name })),
  ]
  const trackOptions: SelectOption[] = [
    { value: '', label: t('contacts.allTracks') },
    ...tracks.map((track) => ({ value: String(track.id), label: track.name })),
  ]
  // Lead statuses are a fixed enum, not fetched from the API
  const leadStatusOptions: SelectOption[] = [
    { value: '', label: t('contacts.allLeadStatuses') },
    ...LEAD_STATUS_OPTIONS,
  ]

  const submitSheet = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    applyFilters({
      studentName: draft.studentName.trim() || undefined,
      phoneNumber: draft.phoneNumber.trim() || undefined,
      trackId: draft.trackId || undefined,
      leadStatus: draft.leadStatus ? Number(draft.leadStatus) : undefined,
      tagIds: draft.tagIds.length > 0 ? draft.tagIds : undefined,
    })
    setFiltersOpen(false)
  }

  const clearFilters = () => {
    setDraft(EMPTY_DRAFT)
    setSelected(new Map())
    setFilters({ pageNumber: 1 })
    setTagQuery('')
  }

  const activeFilters: ActiveFilter[] = []
  const pushFilter = (
    id: string,
    label: string,
    value: string | undefined,
    patch: Partial<ContactFilters>,
  ) => {
    if (value) activeFilters.push({ id, label, value, onRemove: () => applyFilters(patch) })
  }
  pushFilter('contact', t('contacts.contactName'), filters.contactName, { contactName: undefined })
  pushFilter('student', t('contacts.studentName'), filters.studentName, { studentName: undefined })
  pushFilter('phone', t('contacts.phoneNumber'), filters.phoneNumber, { phoneNumber: undefined })
  pushFilter('campaign', t('contacts.campaign'), appliedCampaign?.name ?? filters.campaignId, {
    campaignId: undefined,
  })
  pushFilter(
    'track',
    t('contacts.track'),
    tracks.find((track) => String(track.id) === filters.trackId)?.name ?? filters.trackId,
    { trackId: undefined },
  )
  pushFilter('lead', t('contacts.leadStatus'), leadStatusLabel(filters.leadStatus), {
    leadStatus: undefined,
  })
  for (const tagId of filters.tagIds ?? []) {
    const name = tags.find((tag) => String(tag.id) === tagId)?.name ?? tagId
    pushFilter(`tag-${tagId}`, t('contacts.tags'), name, {
      tagIds: filters.tagIds?.filter((id) => id !== tagId),
    })
  }
  const hasFilters = activeFilters.length > 0
  const sheetFilterCount = activeFilters.filter(
    (filter) => !['contact', 'campaign'].includes(filter.id),
  ).length

  const pageNumber = filters.pageNumber
  const page = contactsQuery.data?.page

  const columns = useMemo<GridColumnDef<Contact>[]>(
    () => [
      {
        id: 'contact',
        meta: { label: t('contacts.contactName') },
        header: () => t('contacts.contactName'),
        cell: ({ row }) => <ContactCell contact={row.original} />,
      },
      {
        id: 'students',
        meta: { label: t('contacts.students') },
        header: () => t('contacts.students'),
        cell: ({ row }) => <StudentChips contact={row.original} />,
      },
      {
        id: 'count',
        meta: { label: t('contacts.studentsCountLabel'), headerClassName: 'w-24' },
        header: () => t('contacts.studentsCountLabel'),
        cell: ({ row }) => (
          <span className="font-semibold tabular-nums text-foreground">
            {row.original.students.length}
          </span>
        ),
      },
      {
        id: 'actions',
        enableHiding: false,
        meta: { headerClassName: 'w-36', cellClassName: 'text-end' },
        header: () => <span className="sr-only">{t('contacts.actions')}</span>,
        cell: ({ row }) => {
          const student = row.original.students[0]
          return (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              disabled={!student}
              title={student ? undefined : t('contacts.profile.noteNeedsStudent')}
              onClick={() =>
                student &&
                void navigate({ pathname: paths.studentProfile(student.id), search: '?note=1' })
              }
              className="text-muted-foreground opacity-70 transition-opacity group-hover:opacity-100 hover:text-primary"
            >
              <StickyNote aria-hidden="true" />
              {t('contacts.addNote')}
            </Button>
          )
        },
      },
    ],
    [t, navigate],
  )

  const goToPage = (next: number) => setFilters((current) => ({ ...current, pageNumber: next }))

  const tableState = contactsQuery.isLoading ? (
    <TableSkeleton rows={8} columns={4} />
  ) : contactsQuery.isError ? (
    <ErrorState
      error={contactsQuery.error}
      onRetry={() => void contactsQuery.refetch()}
      isRetrying={contactsQuery.isFetching}
    />
  ) : pageItems.length === 0 ? (
    <EmptyState
      icon={UsersRound}
      title={hasFilters ? t('contacts.emptyFiltered') : t('contacts.empty')}
      description={hasFilters ? t('contacts.emptyFilteredHint') : t('contacts.emptyHint')}
      action={
        pageNumber > 1 || hasFilters ? (
          <div className="flex flex-wrap justify-center gap-2">
            {pageNumber > 1 && (
              <Button type="button" size="sm" onClick={() => goToPage(Math.max(1, pageNumber - 1))}>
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
  ) : undefined

  return (
    <section className="space-y-6 pb-20">
      <PageHeader
        breadcrumb={t('contacts.breadcrumb')}
        title={t('contacts.title')}
        description={t('contacts.subtitle')}
        actions={
          access.can('contacts.import') ? (
            <Button asChild>
              <Link to={paths.clientsImport}>
                <Upload aria-hidden="true" />
                {t('contacts.importAction')}
              </Link>
            </Button>
          ) : null
        }
      />

      <DataTable
        columns={columns}
        data={pageItems}
        getRowId={(contact) => contact.id}
        getRowLabel={(contact) => contact.name?.trim() || t('contacts.unnamedContact')}
        rowSelection={rowSelection}
        onRowSelectionChange={onRowSelectionChange}
        storageKey={`contacts:${userId}`}
        isFetching={contactsQuery.isFetching && !contactsQuery.isLoading}
        isStale={contactsQuery.isPlaceholderData}
        minWidth={760}
        state={tableState}
        toolbar={
          canFilter ? (
            <>
              <DebouncedSearch
                value={filters.contactName ?? ''}
                onChange={(value) => applyFilters({ contactName: value.trim() || undefined })}
                placeholder={t('contacts.searchPlaceholder')}
              />
              <Select
                aria-label={t('contacts.campaign')}
                value={filters.campaignId ?? ''}
                options={campaignOptions}
                disabled={lookupsQuery.isLoading || lookupsQuery.isError}
                onValueChange={(value) => applyFilters({ campaignId: value || undefined })}
                className="h-9 w-full sm:w-52"
              />
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="h-9"
                onClick={() => setFiltersOpen(true)}
              >
                <SlidersHorizontal aria-hidden="true" />
                {t('table.filters')}
                {sheetFilterCount > 0 && (
                  <span className="grid h-5 min-w-5 place-items-center rounded-full bg-primary px-1 text-[10px] font-bold text-primary-foreground">
                    {sheetFilterCount}
                  </span>
                )}
              </Button>
              <Tooltip>
                <TooltipTrigger asChild>
                  <button
                    type="button"
                    aria-label={t('contacts.dataScopeNote')}
                    className="grid size-9 place-items-center rounded-md text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
                  >
                    <Info aria-hidden="true" className="size-4" />
                  </button>
                </TooltipTrigger>
                <TooltipContent className="max-w-xs leading-5">
                  {t('contacts.dataScopeNote')}
                </TooltipContent>
              </Tooltip>
            </>
          ) : undefined
        }
        filtersBar={<FilterChips filters={activeFilters} onClearAll={clearFilters} />}
        footer={
          <Pagination
            pageNumber={pageNumber}
            hasNextPage={Boolean(page?.hasNextPage)}
            isFetching={contactsQuery.isFetching}
            summary={t('contacts.pageCount', { count: pageItems.length })}
            onPrevious={() => goToPage(Math.max(1, pageNumber - 1))}
            onNext={() => goToPage(pageNumber + 1)}
          />
        }
      />

      {lookupsQuery.isError && (
        <p role="alert" className="text-sm text-destructive">
          {t('contacts.lookupsError')}
        </p>
      )}

      <BulkActionBar
        count={selected.size}
        onClear={() => setSelected(new Map())}
        note={access.isManager && !appliedCampaign ? t('contacts.createTaskNeedsCampaign') : null}
      >
        {access.isManager && (
          <Button
            type="button"
            size="sm"
            onClick={createTaskForSelected}
            disabled={!appliedCampaign}
            className="bg-sidebar-primary text-[#06201d] hover:bg-sidebar-primary/90"
          >
            <ListPlus aria-hidden="true" />
            {t('contacts.createTaskForSelected')}
          </Button>
        )}
      </BulkActionBar>

      <Sheet open={filtersOpen} onOpenChange={setFiltersOpen}>
        <SheetContent side={isRtl ? 'left' : 'right'} className="w-full gap-0 sm:max-w-md">
          <SheetHeader className="border-b border-border">
            <SheetTitle>{t('contacts.filters')}</SheetTitle>
            <SheetDescription>{t('table.filtersHint')}</SheetDescription>
          </SheetHeader>
          <form noValidate onSubmit={submitSheet} className="flex min-h-0 flex-1 flex-col">
            <div className="flex-1 space-y-4 overflow-y-auto p-4">
              <Field label={t('contacts.studentName')}>
                <Input
                  value={draft.studentName}
                  onChange={(event) =>
                    setDraft((current) => ({ ...current, studentName: event.target.value }))
                  }
                />
              </Field>
              <Field label={t('contacts.phoneNumber')}>
                <Input
                  dir="ltr"
                  value={draft.phoneNumber}
                  onChange={(event) =>
                    setDraft((current) => ({ ...current, phoneNumber: event.target.value }))
                  }
                />
              </Field>
              <Field label={t('contacts.track')}>
                <Select
                  value={draft.trackId}
                  options={trackOptions}
                  disabled={lookupsQuery.isLoading || lookupsQuery.isError}
                  onValueChange={(trackId) => setDraft((current) => ({ ...current, trackId }))}
                />
              </Field>
              <Field label={t('contacts.leadStatus')}>
                <Select
                  value={draft.leadStatus}
                  options={leadStatusOptions}
                  onValueChange={(leadStatus) =>
                    setDraft((current) => ({ ...current, leadStatus }))
                  }
                />
              </Field>

              {tags.length > 0 && (
                <fieldset className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <legend className="text-xs font-semibold text-muted-foreground">
                      {t('contacts.tags')}
                    </legend>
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
                  <p className="text-xs leading-5 text-muted-foreground">
                    {t('contacts.tagsHint')}
                  </p>
                  {tags.length > 8 && (
                    <DebouncedSearch
                      value={tagQuery}
                      onChange={setTagQuery}
                      delay={0}
                      placeholder={t('contacts.searchTags')}
                      className="sm:w-full"
                    />
                  )}
                  <div
                    className="flex max-h-56 flex-wrap gap-1.5 overflow-y-auto"
                    role="group"
                    aria-label={t('contacts.tags')}
                  >
                    {visibleTags.length === 0 ? (
                      <p className="py-2 text-sm text-muted-foreground">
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
                            className={cn(
                              'inline-flex h-7 max-w-full items-center gap-1 rounded-full border px-2.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50',
                              active
                                ? 'border-primary bg-primary text-primary-foreground'
                                : 'border-border bg-card text-muted-foreground hover:border-input hover:text-foreground',
                            )}
                          >
                            {active && <Check aria-hidden="true" className="size-3" />}
                            <span className="max-w-40 truncate">{tag.name}</span>
                          </button>
                        )
                      })
                    )}
                  </div>
                </fieldset>
              )}
            </div>
            <SheetFooter className="flex-row justify-end gap-2 border-t border-border">
              <Button type="button" variant="outline" onClick={clearFilters}>
                {t('contacts.clearFilters')}
              </Button>
              <Button type="submit">{t('table.apply')}</Button>
            </SheetFooter>
          </form>
        </SheetContent>
      </Sheet>
    </section>
  )
}

function ContactCell({ contact }: { contact: Contact }) {
  const { t } = useTranslation()
  const displayName = contact.name?.trim() || t('contacts.unnamedContact')
  const firstStudent = contact.students[0]
  return (
    <div className="flex items-center gap-3">
      <span className="grid size-9 shrink-0 place-items-center rounded-full bg-accent text-xs font-bold text-accent-foreground ring-1 ring-inset ring-primary/10">
        {initials(contact.name)}
      </span>
      <div className="min-w-0">
        {firstStudent ? (
          <Link
            to={paths.studentProfile(firstStudent.id)}
            dir="auto"
            className="block truncate font-semibold text-foreground hover:text-primary"
          >
            {displayName}
          </Link>
        ) : (
          <span dir="auto" className="block truncate font-semibold text-foreground">
            {displayName}
          </span>
        )}
        <p className="text-xs text-muted-foreground">{t('contacts.parentAccount')}</p>
      </div>
    </div>
  )
}

function StudentChips({ contact }: { contact: Contact }) {
  const { t } = useTranslation()
  if (contact.students.length === 0) {
    return <span className="text-xs text-muted-foreground">{t('contacts.noStudents')}</span>
  }
  return (
    <ul className="flex flex-wrap gap-1.5">
      {contact.students.map((student) => (
        <li key={student.id}>
          <Link
            to={paths.studentProfile(student.id)}
            dir="auto"
            title={t('contacts.profile.openProfile')}
            className="inline-flex h-7 items-center gap-1.5 rounded-md border border-border bg-muted/50 px-2.5 text-xs font-medium text-foreground/80 transition-colors hover:border-primary/40 hover:bg-accent hover:text-accent-foreground"
          >
            <GraduationCap aria-hidden="true" className="size-3.5 text-muted-foreground" />
            {student.name?.trim() || '—'}
          </Link>
        </li>
      ))}
    </ul>
  )
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="block space-y-1.5 text-xs font-semibold text-muted-foreground">
      <span>{label}</span>
      {children}
    </label>
  )
}
