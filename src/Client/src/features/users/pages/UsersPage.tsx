import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import {
  AtSign,
  Building2,
  CircleDot,
  KeyRound,
  Mail,
  ShieldCheck,
  UserPlus,
  UsersRound,
} from 'lucide-react'
import { Button, buttonVariants } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { PageHeader } from '@/components/common/PageHeader'
import { EmptyState } from '@/components/common/EmptyState'
import { ErrorState } from '@/components/common/ErrorState'
import { TableSkeleton } from '@/components/common/TableSkeleton'
import { Pagination } from '@/components/common/Pagination'
import { ListCard, ListToolbar, ToolbarSearch } from '@/components/common/ListToolbar'
import {
  ClearFiltersButton,
  FilterPill,
  OptionList,
  TextFilterForm,
  type FilterOption,
} from '@/components/common/FilterPill'
import { paths } from '@/app/router/paths'
import { useAccess } from '@/permissions/useAccess'
import { useUserLookups, useUsers } from '../api/users.queries'
import type { UserFilters, UserListItem } from '../types'

export function UsersPage() {
  const { t } = useTranslation()
  const access = useAccess()
  const [filters, setFilters] = useState<UserFilters>({ pageNumber: 1 })

  const lookupsQuery = useUserLookups()
  const departments = lookupsQuery.data?.departments
  const roles = lookupsQuery.data?.roles ?? []

  // مدير الإدارة يرى كل الأقسام، وغيره يرى أقسامه فقط (الباك يفرض ذلك)
  const departmentOptions = useMemo(() => {
    const all = departments ?? []
    return access.isAdmin
      ? all
      : all.filter((department) => access.managerDepartments.includes(department.name.trim()))
  }, [departments, access.isAdmin, access.managerDepartments])

  const defaultDepartmentId =
    !access.isAdmin && departmentOptions[0] ? String(departmentOptions[0].id) : undefined

  // مدير القسم يجب أن يرسل departmentId، وإلا يرفض الباك الطلب:
  // نبنيه أثناء العرض بدل تعديل الحالة داخل effect
  const effectiveDepartmentId = access.isAdmin
    ? filters.departmentId
    : filters.departmentId || defaultDepartmentId

  const effectiveFilters = useMemo<UserFilters>(
    () => ({ ...filters, departmentId: effectiveDepartmentId }),
    [filters, effectiveDepartmentId],
  )

  const canQuery = access.isAdmin || Boolean(effectiveDepartmentId)
  const usersQuery = useUsers(effectiveFilters, canQuery)

  const roleOptions: FilterOption[] = roles.map((role) => ({
    value: String(role.id),
    label: role.name,
  }))

  const departmentFilterOptions: FilterOption[] = departmentOptions.map((department) => ({
    value: String(department.id),
    label: department.name,
  }))

  const patchFilters = (patch: Partial<UserFilters>) =>
    setFilters((current) => ({ ...current, ...patch, pageNumber: 1 }))

  const clearFilters = () => setFilters({ pageNumber: 1 })

  const hasFilters = Boolean(
    filters.name ||
    filters.accountName ||
    filters.email ||
    filters.role ||
    filters.isActive !== undefined,
  )
  const statusOptions: FilterOption[] = [
    { value: 'true', label: t('users.active') },
    { value: 'false', label: t('users.inactive') },
  ]
  const labelOf = (options: FilterOption[], value: string | undefined) =>
    options.find((option) => option.value === value)?.label
  const departmentValue = filters.departmentId || defaultDepartmentId || ''

  const pageNumber = filters.pageNumber
  const page = usersQuery.data?.page

  return (
    <section className="space-y-4">
      <PageHeader
        icon={UsersRound}
        breadcrumb={t('users.breadcrumb')}
        title={t('users.title')}
        description={
          access.isAdmin
            ? t('users.subtitleAll')
            : t('users.subtitleScope', { department: access.managerDepartments.join('، ') })
        }
        actions={
          access.can('users.create') ? (
            <Link to={paths.usersNew} className={buttonVariants()}>
              <UserPlus aria-hidden="true" />
              {t('users.add')}
            </Link>
          ) : null
        }
      />

      <ListCard>
        <ListToolbar
          end={
            <>
              {usersQuery.data && (
                <span className="text-xs text-muted-foreground">
                  {t('users.pageCount', { count: usersQuery.data.items.length })}
                </span>
              )}
              {!access.isAdmin && (
                <span
                  title={t('users.scopeNote')}
                  className="grid size-7 place-items-center rounded-md text-muted-foreground"
                >
                  <ShieldCheck aria-hidden="true" className="size-4" />
                  <span className="sr-only">{t('users.scopeNote')}</span>
                </span>
              )}
            </>
          }
        >
          <ToolbarSearch
            value={filters.name ?? ''}
            onChange={(name) => patchFilters({ name: name || undefined })}
            placeholder={t('users.searchPlaceholder')}
          />
          <FilterPill
            icon={CircleDot}
            label={t('users.status')}
            value={
              filters.isActive === undefined
                ? undefined
                : labelOf(statusOptions, String(filters.isActive))
            }
            onClear={() => patchFilters({ isActive: undefined })}
          >
            {(close) => (
              <OptionList
                options={statusOptions}
                value={filters.isActive === undefined ? '' : String(filters.isActive)}
                onSelect={(status) => {
                  patchFilters({ isActive: status === 'true' })
                  close()
                }}
              />
            )}
          </FilterPill>
          <FilterPill
            icon={KeyRound}
            label={t('users.role')}
            value={labelOf(roleOptions, filters.role)}
            onClear={() => patchFilters({ role: undefined })}
          >
            {(close) => (
              <OptionList
                options={roleOptions}
                value={filters.role ?? ''}
                onSelect={(role) => {
                  patchFilters({ role })
                  close()
                }}
              />
            )}
          </FilterPill>
          {departmentFilterOptions.length > 1 && (
            <FilterPill
              icon={Building2}
              label={t('users.department')}
              value={labelOf(
                departmentFilterOptions,
                access.isAdmin ? filters.departmentId || undefined : departmentValue,
              )}
              onClear={access.isAdmin ? () => patchFilters({ departmentId: undefined }) : undefined}
            >
              {(close) => (
                <OptionList
                  options={departmentFilterOptions}
                  value={departmentValue}
                  onSelect={(departmentId) => {
                    patchFilters({ departmentId })
                    close()
                  }}
                />
              )}
            </FilterPill>
          )}
          <FilterPill
            icon={AtSign}
            label={t('users.username')}
            value={filters.accountName}
            onClear={() => patchFilters({ accountName: undefined })}
          >
            {(close) => (
              <TextFilterForm
                dir="ltr"
                value={filters.accountName ?? ''}
                placeholder={t('users.username')}
                onApply={(accountName) => {
                  patchFilters({ accountName: accountName || undefined })
                  close()
                }}
              />
            )}
          </FilterPill>
          <FilterPill
            icon={Mail}
            label={t('users.email')}
            value={filters.email}
            onClear={() => patchFilters({ email: undefined })}
          >
            {(close) => (
              <TextFilterForm
                dir="ltr"
                value={filters.email ?? ''}
                placeholder={t('users.email')}
                onApply={(email) => {
                  patchFilters({ email: email || undefined })
                  close()
                }}
              />
            )}
          </FilterPill>
          {hasFilters && <ClearFiltersButton onClick={clearFilters} />}
        </ListToolbar>

        {lookupsQuery.isError && (
          <p role="alert" className="border-b border-border px-3 py-2 text-xs text-destructive">
            {t('users.lookupsError')}
          </p>
        )}

        {usersQuery.isLoading ? (
          <TableSkeleton rows={6} columns={5} />
        ) : usersQuery.isError ? (
          <ErrorState
            error={usersQuery.error}
            onRetry={() => void usersQuery.refetch()}
            isRetrying={usersQuery.isFetching}
          />
        ) : !canQuery ? (
          <EmptyState
            icon={ShieldCheck}
            title={t('users.scopeUnavailableTitle')}
            description={t('users.scopeUnavailableDescription')}
          />
        ) : !usersQuery.data?.items.length ? (
          <EmptyState
            icon={UsersRound}
            title={hasFilters ? t('users.emptyFiltered') : t('users.empty')}
            description={hasFilters ? t('users.emptyFilteredHint') : t('users.emptyHint')}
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
                      {t('users.clearFilters')}
                    </Button>
                  )}
                </div>
              ) : null
            }
          />
        ) : (
          <>
            <div
              className={`overflow-x-auto transition-opacity ${usersQuery.isFetching ? 'opacity-60' : ''}`}
            >
              <table className="ws-table min-w-[720px]">
                <thead>
                  <tr>
                    <th scope="col">{t('users.fullName')}</th>
                    <th scope="col">{t('users.username')}</th>
                    <th scope="col">{t('users.email')}</th>
                    <th scope="col" className="w-28">
                      {t('users.status')}
                    </th>
                    <th scope="col" className="w-36">
                      {t('users.actions')}
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {usersQuery.data.items.map((user) => (
                    <UserRow key={user.id} user={user} canEdit={access.can('users.update')} />
                  ))}
                </tbody>
              </table>
            </div>

            <Pagination
              pageNumber={pageNumber}
              hasNextPage={Boolean(page?.hasNextPage)}
              isFetching={usersQuery.isFetching}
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

function UserRow({ user, canEdit }: { user: UserListItem; canEdit: boolean }) {
  const { t } = useTranslation()
  const name = user.fullName?.trim() || '—'

  return (
    <tr>
      <td>
        <div className="flex items-center gap-2.5">
          <span className="grid size-6 shrink-0 place-items-center rounded-full bg-muted text-[11px] font-bold text-foreground/70">
            {name.charAt(0)}
          </span>
          <Link
            to={paths.user(user.id)}
            className="truncate font-semibold text-foreground hover:text-primary hover:underline"
            dir="auto"
            title={user.fullName}
          >
            {name}
          </Link>
        </div>
      </td>
      <td className="text-foreground/75" dir="ltr">
        {user.accountName}
      </td>
      <td className="text-muted-foreground" dir="ltr">
        {user.email || '—'}
      </td>
      <td>
        {user.isActive ? (
          <Badge variant="success">{t('users.active')}</Badge>
        ) : (
          <Badge variant="danger">{t('users.inactive')}</Badge>
        )}
      </td>
      <td>
        <div className="flex gap-1">
          <Link
            to={paths.user(user.id)}
            className={buttonVariants({ variant: 'ghost', size: 'sm' })}
          >
            {t('actions.view')}
          </Link>
          {canEdit && (
            <Link
              to={paths.userEdit(user.id)}
              className={buttonVariants({ variant: 'ghost', size: 'sm' })}
            >
              {t('actions.edit')}
            </Link>
          )}
        </div>
      </td>
    </tr>
  )
}
