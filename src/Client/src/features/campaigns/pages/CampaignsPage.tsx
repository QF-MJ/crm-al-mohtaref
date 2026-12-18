import { useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { ArrowUpRight, Megaphone, Plus } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Select, type SelectOption } from '@/components/ui/select'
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
import { cn } from '@/lib/utils'
import { useAccess } from '@/permissions/useAccess'
import { useAuthStore } from '@/stores/auth.store'
import { useCampaignLookups } from '@/features/lookups'
import { useCampaigns } from '../api/campaigns.queries'
import { CampaignStatusBadge } from '../components/CampaignStatusBadge'
import { CampaignStatusSelect } from '../components/CampaignStatusSelect'
import { useBudgetFormatter } from '../lib/useBudgetFormatter'
import {
  CAMPAIGN_STATUSES,
  type CampaignFilters,
  type CampaignListItem,
  type CampaignStatus,
} from '../types'

function filtersFromParams(params: URLSearchParams): CampaignFilters {
  const page = Number(params.get('page'))
  const status = params.get('status')
  return {
    pageNumber: Number.isInteger(page) && page > 1 ? page : 1,
    title: params.get('title') || undefined,
    trackName: params.get('track') || undefined,
    status: CAMPAIGN_STATUSES.includes(status as CampaignStatus)
      ? (status as CampaignStatus)
      : undefined,
  }
}

function paramsFromFilters(filters: CampaignFilters) {
  return toSearchParams({
    title: filters.title,
    track: filters.trackName,
    status: filters.status,
    page: filters.pageNumber > 1 ? filters.pageNumber : undefined,
  })
}

export function CampaignsPage() {
  const { t } = useTranslation()
  const access = useAccess()
  // Only the organization admin may change status from the list
  const canChangeStatus = access.can('campaigns.changeStatus')
  const formatBudget = useBudgetFormatter()

  const userId = useAuthStore((state) => state.user?.id) ?? ''
  const [params, setParams] = usePersistedSearchParams(`campaigns:${userId}`)
  const filters = useMemo(() => filtersFromParams(params), [params])
  const setFilters = (next: CampaignFilters) => setParams(paramsFromFilters(next))
  const applyFilters = (patch: Partial<CampaignFilters>) =>
    setFilters({ ...filters, ...patch, pageNumber: 1 })

  const lookupsQuery = useCampaignLookups()
  const campaignsQuery = useCampaigns(filters)
  const items = useMemo(() => campaignsQuery.data?.items ?? [], [campaignsQuery.data])

  // The API filters by track name, not id
  const trackOptions: SelectOption[] = [
    { value: '', label: t('campaigns.allTracks') },
    ...(lookupsQuery.data?.tracks ?? []).map((track) => ({ value: track.name, label: track.name })),
  ]

  const clearFilters = () => setFilters({ pageNumber: 1 })
  const goToPage = (pageNumber: number) =>
    setFilters({ ...filters, pageNumber: Math.max(1, pageNumber) })

  const activeFilters: ActiveFilter[] = []
  if (filters.title)
    activeFilters.push({
      id: 'title',
      label: t('campaigns.campaignTitle'),
      value: filters.title,
      onRemove: () => applyFilters({ title: undefined }),
    })
  if (filters.trackName)
    activeFilters.push({
      id: 'track',
      label: t('campaigns.track'),
      value: filters.trackName,
      onRemove: () => applyFilters({ trackName: undefined }),
    })
  const hasFilters = activeFilters.length > 0 || Boolean(filters.status)
  const pageNumber = filters.pageNumber

  const columns = useMemo<GridColumnDef<CampaignListItem>[]>(
    () => [
      {
        id: 'title',
        meta: { label: t('campaigns.campaignTitle') },
        header: () => t('campaigns.campaignTitle'),
        cell: ({ row }) => {
          const title = row.original.title || t('campaigns.untitled')
          return (
            <Link
              to={paths.campaign(row.original.id)}
              dir="auto"
              title={title}
              className="flex items-center gap-3 font-semibold text-foreground hover:text-primary"
            >
              <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-highlight/15 text-highlight">
                <Megaphone aria-hidden="true" className="size-4" />
              </span>
              <span className="truncate">{title}</span>
            </Link>
          )
        },
      },
      {
        id: 'track',
        meta: { label: t('campaigns.track') },
        header: () => t('campaigns.track'),
        cell: ({ row }) => (
          <span dir="auto" className="text-muted-foreground">
            {row.original.trackName || '—'}
          </span>
        ),
      },
      {
        id: 'budget',
        meta: { label: t('campaigns.budget'), headerClassName: 'w-40' },
        header: () => t('campaigns.budget'),
        cell: ({ row }) => (
          <span className="font-semibold tabular-nums text-foreground">
            {formatBudget(row.original.budget)}
          </span>
        ),
      },
      {
        id: 'status',
        meta: { label: t('campaigns.status'), headerClassName: 'w-52' },
        header: () => t('campaigns.status'),
        cell: ({ row }) => {
          const campaign = row.original
          return canChangeStatus ? (
            <CampaignStatusSelect
              campaignId={campaign.id}
              campaignTitle={campaign.title || t('campaigns.untitled')}
              status={campaign.status}
              fallbackLabel={campaign.statusLabel}
            />
          ) : (
            <CampaignStatusBadge status={campaign.status} fallbackLabel={campaign.statusLabel} />
          )
        },
      },
      {
        id: 'open',
        enableHiding: false,
        meta: { headerClassName: 'w-14', cellClassName: 'text-end' },
        header: () => <span className="sr-only">{t('campaigns.actions')}</span>,
        cell: ({ row }) => (
          <Button
            asChild
            variant="ghost"
            size="icon"
            className="size-8 opacity-60 group-hover:opacity-100"
          >
            <Link to={paths.campaign(row.original.id)} aria-label={t('actions.view')}>
              <ArrowUpRight aria-hidden="true" className="rtl:-scale-x-100" />
            </Link>
          </Button>
        ),
      },
    ],
    [t, canChangeStatus, formatBudget],
  )

  const tableState = campaignsQuery.isLoading ? (
    <TableSkeleton rows={6} columns={4} />
  ) : campaignsQuery.isError ? (
    <ErrorState
      error={campaignsQuery.error}
      onRetry={() => void campaignsQuery.refetch()}
      isRetrying={campaignsQuery.isFetching}
    />
  ) : items.length === 0 ? (
    <EmptyState
      icon={Megaphone}
      title={hasFilters ? t('campaigns.emptyFiltered') : t('campaigns.empty')}
      description={hasFilters ? t('campaigns.emptyFilteredHint') : t('campaigns.emptyHint')}
      action={
        hasFilters ? (
          <Button type="button" variant="outline" size="sm" onClick={clearFilters}>
            {t('campaigns.clearFilters')}
          </Button>
        ) : pageNumber > 1 ? (
          <Button type="button" size="sm" onClick={() => goToPage(pageNumber - 1)}>
            {t('pagination.previous')}
          </Button>
        ) : null
      }
    />
  ) : undefined

  const statusTabs: Array<{ value: CampaignStatus | undefined; label: string }> = [
    { value: undefined, label: t('campaigns.allStatuses') },
    ...CAMPAIGN_STATUSES.map((status) => ({
      value: status,
      label: t(`campaigns.statuses.${status}`),
    })),
  ]

  return (
    <section className="space-y-6">
      <PageHeader
        breadcrumb={t('campaigns.breadcrumb')}
        title={t('campaigns.title')}
        description={canChangeStatus ? t('campaigns.resultsManageHint') : t('campaigns.subtitle')}
        actions={
          access.can('campaigns.create') ? (
            <Button asChild>
              <Link to={paths.campaignsNew}>
                <Plus aria-hidden="true" />
                {t('campaigns.create')}
              </Link>
            </Button>
          ) : null
        }
      />

      <nav
        aria-label={t('campaigns.status')}
        className="-mx-1 flex gap-1 overflow-x-auto px-1 pb-1 [scrollbar-width:none]"
      >
        {statusTabs.map((tab) => {
          const active = filters.status === tab.value
          return (
            <button
              key={tab.value ?? 'all'}
              type="button"
              aria-pressed={active}
              onClick={() => applyFilters({ status: tab.value })}
              className={cn(
                'h-8 shrink-0 rounded-full border px-3.5 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50',
                active
                  ? 'border-foreground bg-foreground text-background'
                  : 'border-border bg-card text-muted-foreground hover:border-input hover:text-foreground',
              )}
            >
              {tab.label}
            </button>
          )
        })}
      </nav>

      <DataTable
        columns={columns}
        data={items}
        getRowId={(campaign) => campaign.id}
        storageKey={`campaigns:${userId}`}
        isFetching={campaignsQuery.isFetching && !campaignsQuery.isLoading}
        isStale={campaignsQuery.isPlaceholderData}
        minWidth={760}
        state={tableState}
        toolbar={
          <>
            <DebouncedSearch
              value={filters.title ?? ''}
              onChange={(value) => applyFilters({ title: value.trim() || undefined })}
              placeholder={t('campaigns.titlePlaceholder')}
            />
            <Select
              aria-label={t('campaigns.track')}
              value={filters.trackName ?? ''}
              options={trackOptions}
              disabled={lookupsQuery.isLoading || lookupsQuery.isError}
              onValueChange={(value) => applyFilters({ trackName: value || undefined })}
              className="h-9 w-full sm:w-48"
            />
          </>
        }
        filtersBar={<FilterChips filters={activeFilters} onClearAll={clearFilters} />}
        footer={
          <Pagination
            pageNumber={pageNumber}
            hasNextPage={Boolean(campaignsQuery.data?.page.hasNextPage)}
            isFetching={campaignsQuery.isFetching}
            summary={t('campaigns.pageCount', { count: items.length })}
            onPrevious={() => goToPage(pageNumber - 1)}
            onNext={() => goToPage(pageNumber + 1)}
          />
        }
      />

      {lookupsQuery.isError && (
        <p role="alert" className="text-sm text-destructive">
          {t('campaigns.lookupsError')}
        </p>
      )}
    </section>
  )
}
