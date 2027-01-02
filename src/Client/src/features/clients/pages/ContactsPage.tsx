import { useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import {
  BriefcaseBusiness,
  CircleDot,
  CreditCard,
  GraduationCap,
  Info,
  ListPlus,
  Shuffle,
  Megaphone,
  Phone,
  PhoneCall,
  Route,
  StickyNote,
  Tag,
  Upload,
  UsersRound,
} from 'lucide-react'
import { Button, buttonVariants } from '@/components/ui/button'
import { PageHeader } from '@/components/common/PageHeader'
import { EmptyState } from '@/components/common/EmptyState'
import { ErrorState } from '@/components/common/ErrorState'
import { TableSkeleton } from '@/components/common/TableSkeleton'
import { Pagination } from '@/components/common/Pagination'
import { ListCard, ListToolbar, SelectionBar, ToolbarSearch } from '@/components/common/ListToolbar'
import {
  ClearFiltersButton,
  FilterPill,
  OptionList,
  TextFilterForm,
  type FilterOption,
} from '@/components/common/FilterPill'
import { paths } from '@/app/router/paths'
import { usePersistedSearchParams, toSearchParams } from '@/hooks/usePersistedSearchParams'
import { useAccess } from '@/permissions/useAccess'
import { useAuthStore } from '@/stores/auth.store'
import { LookupOptionList, useLookupOptions, useLookups } from '@/features/lookups'
import {
  AUTO_DISTRIBUTE_MODE,
  canCreateCustomerTasks,
  customerTaskTypesFor,
  type DistributeState,
  type TaskCreateState,
} from '@/features/tasks'
import {
  CONTACT_STATUSES,
  LEAD_STATUSES,
  PAYMENT_STATUSES,
  parseContactStatus,
  parseLeadStatus,
  parsePaymentStatus,
} from '@/lib/customerStatuses'
import { useContacts } from '../api/contacts.queries'
import type { Contact, ContactFilters } from '../types'

// الفلاتر المطبقة ورقم الصفحة تعيش في الرابط، فتبقى عند الرجوع من صفحة أخرى
function filtersFromParams(params: URLSearchParams, canFilter: boolean): ContactFilters {
  const page = Number(params.get('page'))
  const tags = params.get('tags')?.split(',').filter(Boolean)
  return {
    pageNumber: Number.isInteger(page) && page > 1 ? page : 1,
    contactName: params.get('contact') || undefined,
    studentName: params.get('student') || undefined,
    phoneNumber: params.get('phone') || undefined,
    // القيم بالاسم الإنجليزي؛ أي قيمة قديمة (أرقام التعداد السابق) تُتجاهل
    contactStatus: parseContactStatus(params.get('contactStatus')),
    paymentStatus: parsePaymentStatus(params.get('payment')),
    // The backend answers 403 when these are sent without permission
    ...(canFilter && {
      campaignId: params.get('campaign') || undefined,
      trackId: params.get('track') || undefined,
      leadStatus: parseLeadStatus(params.get('lead')),
      tagIds: tags?.length ? tags : undefined,
    }),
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
    contactStatus: filters.contactStatus,
    payment: filters.paymentStatus,
    tags: filters.tagIds?.join(','),
    page: filters.pageNumber > 1 ? filters.pageNumber : undefined,
  })
}

export function ContactsPage() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const access = useAccess()
  const canFilter = access.can('contacts.filter')

  // مفتاح لكل مستخدم: من يسجّل الدخول بعد غيره في نفس التبويب لا يرث فلاتره
  const userId = useAuthStore((state) => state.user?.id) ?? ''
  const [params, setParams] = usePersistedSearchParams(`contacts:${userId}`)
  const filters = useMemo(() => filtersFromParams(params, canFilter), [params, canFilter])
  const setFilters = (next: ContactFilters | ((current: ContactFilters) => ContactFilters)) =>
    setParams(paramsFromFilters(typeof next === 'function' ? next(filters) : next))

  // نحفظ العميل كاملاً (مع طلابه) لأن إنشاء المهمة يحتاج معرّفات الطلاب، والتحديد يبقى عبر الصفحات
  const [selected, setSelected] = useState<Map<string, Contact>>(new Map())

  const lookupsQuery = useLookups(canFilter)
  const campaignOptions = useLookupOptions('campaigns', {
    selectedIds: filters.campaignId ? [filters.campaignId] : [],
    enabled: canFilter,
  })
  const tagOptions = useLookupOptions('tags', { selectedIds: filters.tagIds, enabled: canFilter })
  const contactsQuery = useContacts(filters)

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
  const appliedCampaign = filters.campaignId ? campaignOptions.selected[0] : undefined

  // مهام التواصل والدفع: مدير الإدارة أو مدير المبيعات فقط (EnsureCanManageTaskType)
  const canCreateTasks = canCreateCustomerTasks(access)
  // الحملة إلزامية، وفلتر حالة التواصل/الدفع هو ما يحدد نوع المهمة المسموح
  const hasAllowedStatus =
    customerTaskTypesFor({
      contactStatus: filters.contactStatus,
      paymentStatus: filters.paymentStatus,
    }).length > 0
  const createBlockedReason = !appliedCampaign
    ? t('contacts.createTaskNeedsCampaign')
    : !hasAllowedStatus
      ? t('contacts.createTaskNeedsStatus')
      : ''

  // تواصل/دفع: ننقل الحملة وفلاتر الحالة والعملاء المحددين وطلابهم إلى صفحة إنشاء المهمة
  const createTaskForSelected = () => {
    if (!appliedCampaign || createBlockedReason) return
    const state: TaskCreateState = {
      campaign: { id: String(appliedCampaign.id), name: appliedCampaign.name },
      statusFilter: { contactStatus: filters.contactStatus, paymentStatus: filters.paymentStatus },
      customers: [...selected.values()].map((contact) => ({
        id: contact.id,
        name: contact.name,
        students: contact.students,
      })),
    }
    navigate(paths.taskNew, { state })
  }

  // التوزيع التلقائي: لا يعتمد على التحديد، بل على كل العملاء المطابقين للفلاتر (مدير الإدارة/المبيعات)
  const startDistribution = () => {
    if (!appliedCampaign || createBlockedReason) return
    const state: DistributeState = {
      campaign: { id: String(appliedCampaign.id), name: appliedCampaign.name },
      filters: {
        trackId: filters.trackId,
        trackName: filters.trackId ? labelOf(trackOptions, filters.trackId) : undefined,
        leadStatus: filters.leadStatus,
        contactStatus: filters.contactStatus,
        paymentStatus: filters.paymentStatus,
        tagIds: filters.tagIds,
        tagNames: filters.tagIds?.map((id) => tagOptions.nameOf(id) ?? id),
      },
    }
    navigate({ pathname: paths.taskNew, search: `?mode=${AUTO_DISTRIBUTE_MODE}` }, { state })
  }

  const openNoteFor = (studentId: string) => {
    void navigate({ pathname: paths.studentProfile(studentId), search: '?note=1' })
  }

  const trackOptions: FilterOption[] = (lookupsQuery.data?.tracks ?? []).map((track) => ({
    value: String(track.id),
    label: track.name,
  }))


  // الحالات تعدادات ثابتة في الباك (لا تُجلب من الـ API)
  const leadStatusOptions: FilterOption[] = LEAD_STATUSES.map(({ value }) => ({
    value,
    label: t(`customerStatus.lead.${value}`),
  }))
  const contactStatusOptions: FilterOption[] = CONTACT_STATUSES.map(({ value }) => ({
    value,
    label: t(`customerStatus.contact.${value}`),
  }))
  const paymentStatusOptions: FilterOption[] = PAYMENT_STATUSES.map(({ value }) => ({
    value,
    label: t(`customerStatus.payment.${value}`),
  }))

  const patchFilters = (patch: Partial<ContactFilters>) => {
    setSelected(new Map())
    setFilters((current) => ({ ...current, ...patch, pageNumber: 1 }))
  }

  const toggleTag = (tagId: string) => {
    const current = filters.tagIds ?? []
    const next = current.includes(tagId)
      ? current.filter((id) => id !== tagId)
      : [...current, tagId]
    patchFilters({ tagIds: next.length > 0 ? next : undefined })
  }

  const clearFilters = () => {
    setSelected(new Map())
    setFilters({ pageNumber: 1 })
  }

  const hasFilters = Boolean(
    filters.contactName ||
    filters.studentName ||
    filters.phoneNumber ||
    filters.campaignId ||
    filters.trackId ||
    filters.leadStatus ||
    filters.contactStatus ||
    filters.paymentStatus ||
    filters.tagIds?.length,
  )
  const labelOf = (options: FilterOption[], value: string | undefined) =>
    options.find((option) => option.value === value)?.label ?? value ?? ''
  const tagsLabel = (filters.tagIds ?? [])
    .map((id) => tagOptions.nameOf(id) ?? '…')
    .join('، ')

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
          <>
            {canCreateTasks && (
              <span className="flex flex-col items-end gap-1">
                <span title={createBlockedReason || undefined}>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={startDistribution}
                    disabled={Boolean(createBlockedReason)}
                    aria-describedby={createBlockedReason ? 'distribute-blocked' : undefined}
                  >
                    <Shuffle aria-hidden="true" />
                    {t('contacts.autoDistribute')}
                  </Button>
                </span>
                {createBlockedReason && (
                  <span id="distribute-blocked" className="max-w-xs text-xs text-amber-700">
                    {!appliedCampaign ? t('contacts.distributeNeedsCampaign') : createBlockedReason}
                  </span>
                )}
              </span>
            )}
            {access.can('contacts.import') ? (
              <Link to={paths.clientsImport} className={buttonVariants()}>
                <Upload aria-hidden="true" />
                {t('contacts.importAction')}
              </Link>
            ) : null}
          </>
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
          <ToolbarSearch
            value={filters.contactName ?? ''}
            onChange={(contactName) => patchFilters({ contactName: contactName || undefined })}
            placeholder={t('contacts.searchPlaceholder')}
          />
          {canFilter && (
            <>
              <FilterPill
                icon={Megaphone}
                label={t('contacts.campaign')}
                value={
                  filters.campaignId
                    ? (campaignOptions.nameOf(filters.campaignId) ?? '…')
                    : undefined
                }
                onClear={() => patchFilters({ campaignId: undefined })}
              >
                {(close) => (
                  <LookupOptionList
                    options={campaignOptions}
                    values={filters.campaignId ? [filters.campaignId] : []}
                    onSelect={(campaign) => {
                      patchFilters({ campaignId: campaign.id })
                      close()
                    }}
                  />
                )}
              </FilterPill>
              <FilterPill
                icon={CircleDot}
                label={t('contacts.leadStatus')}
                value={
                  filters.leadStatus ? labelOf(leadStatusOptions, filters.leadStatus) : undefined
                }
                onClear={() => patchFilters({ leadStatus: undefined })}
              >
                {(close) => (
                  <OptionList
                    options={leadStatusOptions}
                    value={filters.leadStatus ?? ''}
                    onSelect={(leadStatus) => {
                      patchFilters({ leadStatus: parseLeadStatus(leadStatus) })
                      close()
                    }}
                  />
                )}
              </FilterPill>
            </>
          )}
          <FilterPill
            icon={PhoneCall}
            label={t('contacts.contactStatus')}
            value={
              filters.contactStatus
                ? labelOf(contactStatusOptions, filters.contactStatus)
                : undefined
            }
            onClear={() => patchFilters({ contactStatus: undefined })}
          >
            {(close) => (
              <OptionList
                options={contactStatusOptions}
                value={filters.contactStatus ?? ''}
                onSelect={(contactStatus) => {
                  patchFilters({ contactStatus: parseContactStatus(contactStatus) })
                  close()
                }}
              />
            )}
          </FilterPill>
          <FilterPill
            icon={CreditCard}
            label={t('contacts.paymentStatus')}
            value={
              filters.paymentStatus
                ? labelOf(paymentStatusOptions, filters.paymentStatus)
                : undefined
            }
            onClear={() => patchFilters({ paymentStatus: undefined })}
          >
            {(close) => (
              <OptionList
                options={paymentStatusOptions}
                value={filters.paymentStatus ?? ''}
                onSelect={(paymentStatus) => {
                  patchFilters({ paymentStatus: parsePaymentStatus(paymentStatus) })
                  close()
                }}
              />
            )}
          </FilterPill>
          {canFilter && (
            <>
              <FilterPill
                icon={Tag}
                label={t('contacts.tags')}
                value={tagsLabel || undefined}
                onClear={() => patchFilters({ tagIds: undefined })}
              >
                {() => (
                  <LookupOptionList
                    multiple
                    options={tagOptions}
                    values={filters.tagIds ?? []}
                    onSelect={(tag) => toggleTag(tag.id)}
                    onClear={() => patchFilters({ tagIds: undefined })}
                  />
                )}
              </FilterPill>
              <FilterPill
                icon={Route}
                label={t('contacts.track')}
                value={filters.trackId ? labelOf(trackOptions, filters.trackId) : undefined}
                onClear={() => patchFilters({ trackId: undefined })}
              >
                {(close) => (
                  <OptionList
                    options={trackOptions}
                    value={filters.trackId ?? ''}
                    onSelect={(trackId) => {
                      patchFilters({ trackId })
                      close()
                    }}
                  />
                )}
              </FilterPill>
            </>
          )}
          <FilterPill
            icon={GraduationCap}
            label={t('contacts.studentName')}
            value={filters.studentName}
            onClear={() => patchFilters({ studentName: undefined })}
          >
            {(close) => (
              <TextFilterForm
                value={filters.studentName ?? ''}
                placeholder={t('contacts.studentName')}
                onApply={(studentName) => {
                  patchFilters({ studentName: studentName || undefined })
                  close()
                }}
              />
            )}
          </FilterPill>
          <FilterPill
            icon={Phone}
            label={t('contacts.phoneNumber')}
            value={filters.phoneNumber}
            onClear={() => patchFilters({ phoneNumber: undefined })}
          >
            {(close) => (
              <TextFilterForm
                dir="ltr"
                value={filters.phoneNumber ?? ''}
                placeholder={t('contacts.phoneNumber')}
                onApply={(phoneNumber) => {
                  patchFilters({ phoneNumber: phoneNumber || undefined })
                  close()
                }}
              />
            )}
          </FilterPill>
          {hasFilters && <ClearFiltersButton onClick={clearFilters} />}
        </ListToolbar>

        {(lookupsQuery.isError || campaignOptions.isError || tagOptions.isError) && (
          <p role="alert" className="border-b border-border px-3 py-2 text-xs text-destructive">
            {t('contacts.lookupsError')}
          </p>
        )}

        {selected.size > 0 && (
          <SelectionBar count={t('contacts.selectedCount', { count: selected.size })}>
            {canCreateTasks && createBlockedReason && (
              <span id="create-task-blocked" className="text-xs text-amber-700">
                {createBlockedReason}
              </span>
            )}
            {canCreateTasks && (
              <span title={createBlockedReason || undefined}>
                <Button
                  type="button"
                  size="sm"
                  onClick={createTaskForSelected}
                  disabled={Boolean(createBlockedReason)}
                  aria-describedby={createBlockedReason ? 'create-task-blocked' : undefined}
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
                    {canCreateTasks && (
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
                    )}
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
                      selectable={canCreateTasks}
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
  selectable,
  selected,
  onToggle,
  onOpenNote,
}: {
  contact: Contact
  selectable: boolean
  selected: boolean
  onToggle: () => void
  onOpenNote?: () => void
}) {
  const { t } = useTranslation()
  const displayName = contact.name?.trim() || t('contacts.unnamedContact')
  const firstStudent = contact.students[0]

  return (
    <tr data-selected={selected}>
      {selectable && (
        <td className="ws-check">
          <input
            type="checkbox"
            checked={selected}
            onChange={onToggle}
            aria-label={t('contacts.selectRow', { name: displayName })}
            className="size-4 cursor-pointer rounded border-slate-300 accent-teal-700"
          />
        </td>
      )}
      <td>
        <div className="flex items-center gap-2.5">
          <span className="grid size-8 shrink-0 place-items-center rounded-full bg-brand-soft text-xs font-bold text-primary">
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
            <p className="text-xs text-muted-foreground">{t('contacts.parentAccount')}</p>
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
