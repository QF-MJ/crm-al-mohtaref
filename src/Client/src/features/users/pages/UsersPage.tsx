import { useMemo, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Eye, PencilLine, ShieldCheck, SlidersHorizontal, UserPlus, UsersRound } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Select, type SelectOption } from '@/components/ui/select'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { DataTable } from '@/components/data-table/DataTable'
import type { GridColumnDef } from '@/components/data-table/features'
import { DebouncedSearch, FilterChips, type ActiveFilter } from '@/components/data-table/parts'
import { PageHeader } from '@/components/common/PageHeader'
import { EmptyState } from '@/components/common/EmptyState'
import { ErrorState } from '@/components/common/ErrorState'
import { TableSkeleton } from '@/components/common/TableSkeleton'
import { Pagination } from '@/components/common/Pagination'
import { paths } from '@/app/router/paths'
import { toSearchParams, usePersistedSearchParams } from '@/hooks/usePersistedSearchParams'
import { initials } from '@/lib/utils'
import { useAccess } from '@/permissions/useAccess'
import { useAuthStore } from '@/stores/auth.store'
import { useUserLookups, useUsers } from '../api/users.queries'
import type { UserFilters, UserListItem } from '../types'

// Filters and page live in the URL so the view can be shared and restored
function filtersFromParams(params: URLSearchParams): UserFilters {
  const page = Number(params.get('page'))
  const status = params.get('status')
  return {
    pageNumber: Number.isInteger(page) && page > 1 ? page : 1,
    name: params.get('name') || undefined,
    accountName: params.get('account') || undefined,
    email: params.get('email') || undefined,
    isActive: status === 'active' ? true : status === 'inactive' ? false : undefined,
    role: params.get('role') || undefined,
    departmentId: params.get('department') || undefined,
  }
}

function paramsFromFilters(filters: UserFilters) {
  return toSearchParams({
    name: filters.name,
    account: filters.accountName,
    email: filters.email,
    status: filters.isActive === undefined ? undefined : filters.isActive ? 'active' : 'inactive',
    role: filters.role,
    department: filters.departmentId,
    page: filters.pageNumber > 1 ? filters.pageNumber : undefined,
  })
}

export function UsersPage() {
  const { t } = useTranslation()
  const access = useAccess()
  const userId = useAuthStore((state) => state.user?.id) ?? ''
  const [params, setParams] = usePersistedSearchParams(`users:${userId}`)
  const filters = useMemo(() => filtersFromParams(params), [params])
  const setFilters = (next: UserFilters) => setParams(paramsFromFilters(next))
  const applyFilters = (patch: Partial<UserFilters>) =>
    setFilters({ ...filters, ...patch, pageNumber: 1 })

  const lookupsQuery = useUserLookups()
  const departments = lookupsQuery.data?.departments
  const roles = lookupsQuery.data?.roles ?? []

  // Admins see every department; managers only their own (the API enforces it)
  const departmentOptions = useMemo(() => {
    const all = departments ?? []
    return access.isAdmin
      ? all
      : all.filter((department) => access.managerDepartments.includes(department.name.trim()))
  }, [departments, access.isAdmin, access.managerDepartments])

  const defaultDepartmentId =
    !access.isAdmin && departmentOptions[0] ? String(departmentOptions[0].id) : undefined

  // Department managers must send departmentId or the API rejects the request
  const effectiveDepartmentId = access.isAdmin
    ? filters.departmentId
    : filters.departmentId || defaultDepartmentId

  const effectiveFilters = useMemo<UserFilters>(
    () => ({ ...filters, departmentId: effectiveDepartmentId }),
    [filters, effectiveDepartmentId],
  )

  const canQuery = access.isAdmin || Boolean(effectiveDepartmentId)
  const usersQuery = useUsers(effectiveFilters, canQuery)
  const items = useMemo(() => usersQuery.data?.items ?? [], [usersQuery.data])

  const statusOptions: SelectOption[] = [
    { value: '', label: t('users.allStatuses') },
    { value: 'active', label: t('users.active') },
    { value: 'inactive', label: t('users.inactive') },
  ]
  const roleOptions: SelectOption[] = [
    { value: '', label: t('users.allRoles') },
    ...roles.map((role) => ({ value: String(role.id), label: role.name })),
  ]
  const departmentFilterOptions: SelectOption[] = [
    ...(access.isAdmin ? [{ value: '', label: t('users.allDepartments') }] : []),
    ...departmentOptions.map((department) => ({
      value: String(department.id),
      label: department.name,
    })),
  ]

  const clearFilters = () => setFilters({ pageNumber: 1 })

  const activeFilters: ActiveFilter[] = []
  const pushFilter = (
    id: string,
    label: string,
    value: string | undefined,
    patch: Partial<UserFilters>,
  ) => {
    if (value) activeFilters.push({ id, label, value, onRemove: () => applyFilters(patch) })
  }
  pushFilter('name', t('users.fullName'), filters.name, { name: undefined })
  pushFilter('account', t('users.username'), filters.accountName, { accountName: undefined })
  pushFilter('email', t('users.email'), filters.email, { email: undefined })
  pushFilter(
    'status',
    t('users.status'),
    filters.isActive === undefined
      ? undefined
      : filters.isActive
        ? t('users.active')
        : t('users.inactive'),
    { isActive: undefined },
  )
  pushFilter(
    'role',
    t('users.role'),
    roleOptions.find((option) => option.value && option.value === filters.role)?.label,
    { role: undefined },
  )
  if (access.isAdmin) {
    pushFilter(
      'department',
      t('users.department'),
      departmentFilterOptions.find(
        (option) => option.value && option.value === filters.departmentId,
      )?.label,
      { departmentId: undefined },
    )
  }
  const hasFilters = activeFilters.length > 0
  const pageNumber = filters.pageNumber
  const page = usersQuery.data?.page
  const canEdit = access.can('users.update')

  const columns = useMemo<GridColumnDef<UserListItem>[]>(
    () => [
      {
        id: 'name',
        meta: { label: t('users.fullName') },
        header: () => t('users.fullName'),
        cell: ({ row }) => {
          const user = row.original
          return (
            <Link
              to={paths.user(user.id)}
              className="group/name flex items-center gap-3"
              title={user.fullName}
            >
              <span className="grid size-9 shrink-0 place-items-center rounded-full bg-accent text-xs font-bold text-accent-foreground ring-1 ring-inset ring-primary/10">
                {initials(user.fullName)}
              </span>
              <span
                dir="auto"
                className="truncate font-semibold text-foreground group-hover/name:text-primary"
              >
                {user.fullName?.trim() || '—'}
              </span>
            </Link>
          )
        },
      },
      {
        id: 'account',
        meta: { label: t('users.username') },
        header: () => t('users.username'),
        cell: ({ row }) => (
          <span dir="ltr" className="font-mono text-xs text-muted-foreground">
            @{row.original.accountName}
          </span>
        ),
      },
      {
        id: 'email',
        meta: { label: t('users.email') },
        header: () => t('users.email'),
        cell: ({ row }) => (
          <span dir="ltr" className="text-muted-foreground">
            {row.original.email || '—'}
          </span>
        ),
      },
      {
        id: 'status',
        meta: { label: t('users.status'), headerClassName: 'w-32' },
        header: () => t('users.status'),
        cell: ({ row }) =>
          row.original.isActive ? (
            <Badge variant="success" dot>
              {t('users.active')}
            </Badge>
          ) : (
            <Badge variant="danger" dot>
              {t('users.inactive')}
            </Badge>
          ),
      },
      {
        id: 'actions',
        enableHiding: false,
        meta: { headerClassName: 'w-28', cellClassName: 'text-end' },
        header: () => <span className="sr-only">{t('users.actions')}</span>,
        cell: ({ row }) => (
          <div className="flex justify-end gap-1 opacity-70 transition-opacity group-hover:opacity-100">
            <Button asChild variant="ghost" size="icon" className="size-8">
              <Link to={paths.user(row.original.id)} aria-label={t('actions.view')}>
                <Eye aria-hidden="true" />
              </Link>
            </Button>
            {canEdit && (
              <Button asChild variant="ghost" size="icon" className="size-8">
                <Link to={paths.userEdit(row.original.id)} aria-label={t('actions.edit')}>
                  <PencilLine aria-hidden="true" />
                </Link>
              </Button>
            )}
          </div>
        ),
      },
    ],
    [t, canEdit],
  )

  const tableState = !canQuery ? (
    <EmptyState
      icon={ShieldCheck}
      title={t('users.scopeUnavailableTitle')}
      description={t('users.scopeUnavailableDescription')}
    />
  ) : usersQuery.isLoading ? (
    <TableSkeleton rows={8} columns={4} />
  ) : usersQuery.isError ? (
    <ErrorState
      error={usersQuery.error}
      onRetry={() => void usersQuery.refetch()}
      isRetrying={usersQuery.isFetching}
    />
  ) : items.length === 0 ? (
    <EmptyState
      icon={UsersRound}
      title={hasFilters ? t('users.emptyFiltered') : t('users.empty')}
      description={hasFilters ? t('users.emptyFilteredHint') : t('users.emptyHint')}
      action={
        hasFilters ? (
          <Button type="button" variant="outline" size="sm" onClick={clearFilters}>
            {t('users.clearFilters')}
          </Button>
        ) : pageNumber > 1 ? (
          <Button
            type="button"
            size="sm"
            onClick={() => setFilters({ ...filters, pageNumber: pageNumber - 1 })}
          >
            {t('pagination.previous')}
          </Button>
        ) : null
      }
    />
  ) : undefined

  return (
    <section className="space-y-6">
      <PageHeader
        breadcrumb={t('users.breadcrumb')}
        title={t('users.title')}
        description={
          access.isAdmin
            ? t('users.subtitleAll')
            : t('users.subtitleScope', { department: access.managerDepartments.join('، ') })
        }
        actions={
          access.can('users.create') ? (
            <Button asChild>
              <Link to={paths.usersNew}>
                <UserPlus aria-hidden="true" />
                {t('users.add')}
              </Link>
            </Button>
          ) : null
        }
      />

      <DataTable
        columns={columns}
        data={items}
        getRowId={(user) => String(user.id)}
        storageKey={`users:${userId}`}
        isFetching={usersQuery.isFetching && !usersQuery.isLoading}
        isStale={usersQuery.isPlaceholderData}
        state={tableState}
        toolbar={
          <>
            <DebouncedSearch
              value={filters.name ?? ''}
              onChange={(value) => applyFilters({ name: value.trim() || undefined })}
              placeholder={t('users.searchPlaceholder')}
            />
            <Select
              aria-label={t('users.status')}
              value={filters.isActive === undefined ? '' : filters.isActive ? 'active' : 'inactive'}
              options={statusOptions}
              onValueChange={(value) =>
                applyFilters({ isActive: value === '' ? undefined : value === 'active' })
              }
              className="h-9 w-full sm:w-36"
            />
            <Select
              aria-label={t('users.role')}
              value={filters.role ?? ''}
              options={roleOptions}
              onValueChange={(value) => applyFilters({ role: value || undefined })}
              className="h-9 w-full sm:w-36"
            />
            <Select
              aria-label={t('users.department')}
              value={filters.departmentId || defaultDepartmentId || ''}
              options={departmentFilterOptions}
              disabled={departmentFilterOptions.length <= 1}
              onValueChange={(value) => applyFilters({ departmentId: value || undefined })}
              className="h-9 w-full sm:w-44"
            />
            <MoreFilters
              accountName={filters.accountName ?? ''}
              email={filters.email ?? ''}
              onApply={(accountName, email) =>
                applyFilters({
                  accountName: accountName.trim() || undefined,
                  email: email.trim() || undefined,
                })
              }
            />
          </>
        }
        filtersBar={<FilterChips filters={activeFilters} onClearAll={clearFilters} />}
        footer={
          <Pagination
            pageNumber={pageNumber}
            hasNextPage={Boolean(page?.hasNextPage)}
            isFetching={usersQuery.isFetching}
            summary={t('users.pageCount', { count: items.length })}
            onPrevious={() => setFilters({ ...filters, pageNumber: Math.max(1, pageNumber - 1) })}
            onNext={() => setFilters({ ...filters, pageNumber: pageNumber + 1 })}
          />
        }
      />

      {!access.isAdmin && (
        <p className="flex items-center gap-2 text-xs text-muted-foreground">
          <ShieldCheck aria-hidden="true" className="size-4 shrink-0" />
          {t('users.scopeNote')}
        </p>
      )}
      {lookupsQuery.isError && (
        <p role="alert" className="text-sm text-destructive">
          {t('users.lookupsError')}
        </p>
      )}
    </section>
  )
}

function MoreFilters({
  accountName,
  email,
  onApply,
}: {
  accountName: string
  email: string
  onApply: (accountName: string, email: string) => void
}) {
  const { t } = useTranslation()
  const [open, setOpen] = useState(false)
  const [draft, setDraft] = useState({ accountName, email })
  const active = Number(Boolean(accountName)) + Number(Boolean(email))

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    onApply(draft.accountName, draft.email)
    setOpen(false)
  }

  return (
    <Popover
      open={open}
      onOpenChange={(next) => {
        if (next) setDraft({ accountName, email })
        setOpen(next)
      }}
    >
      <PopoverTrigger asChild>
        <Button type="button" variant="outline" size="sm" className="h-9">
          <SlidersHorizontal aria-hidden="true" />
          {t('table.filters')}
          {active > 0 && (
            <span className="grid h-5 min-w-5 place-items-center rounded-full bg-primary px-1 text-[10px] font-bold text-primary-foreground">
              {active}
            </span>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-72">
        <form onSubmit={submit} className="space-y-3">
          <label className="block space-y-1.5 text-xs font-semibold text-muted-foreground">
            <span>{t('users.username')}</span>
            <Input
              dir="ltr"
              value={draft.accountName}
              onChange={(event) =>
                setDraft((current) => ({ ...current, accountName: event.target.value }))
              }
            />
          </label>
          <label className="block space-y-1.5 text-xs font-semibold text-muted-foreground">
            <span>{t('users.email')}</span>
            <Input
              dir="ltr"
              value={draft.email}
              onChange={(event) =>
                setDraft((current) => ({ ...current, email: event.target.value }))
              }
            />
          </label>
          <Button type="submit" size="sm" className="w-full">
            {t('table.apply')}
          </Button>
        </form>
      </PopoverContent>
    </Popover>
  )
}
