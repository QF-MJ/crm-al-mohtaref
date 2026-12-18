import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { Megaphone, Plus } from 'lucide-react'
import { Button, buttonVariants } from '@/components/ui/button'
import { Select, type SelectOption } from '@/components/ui/select'
import { PageHeader } from '@/components/common/PageHeader'
import { EmptyState } from '@/components/common/EmptyState'
import { ErrorState } from '@/components/common/ErrorState'
import { TableSkeleton } from '@/components/common/TableSkeleton'
import { Pagination } from '@/components/common/Pagination'
import {
  FilterChips,
  ListCard,
  ListToolbar,
  ToolbarSearch,
  type ActiveFilter,
} from '@/components/common/ListToolbar'
import { paths } from '@/app/router/paths'
import { useAccess } from '@/permissions/useAccess'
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

export function CampaignsPage() {
  const { t } = useTranslation()
  const access = useAccess()
  // تغيير الحالة من القائمة: مدير الإدارة فقط (PATCH /api/campaigns/{id}/status)
  const canChangeStatus = access.can('campaigns.changeStatus')

  const [filters, setFilters] = useState<CampaignFilters>({ pageNumber: 1 })

  const lookupsQuery = useCampaignLookups()
  const campaignsQuery = useCampaigns(filters)

  const statusOptions: SelectOption[] = [
    { value: '', label: t('campaigns.allStatuses') },
    ...CAMPAIGN_STATUSES.map((status) => ({
      value: status,
      label: t(`campaigns.statuses.${status}`),
    })),
  ]
  // الباك يفلتر باسم المسار (TrackName) وليس بالمعرّف، لذلك قيمة الخيار هي الاسم
  const trackOptions: SelectOption[] = [
    { value: '', label: t('campaigns.allTracks') },
    ...(lookupsQuery.data?.tracks ?? []).map((track) => ({ value: track.name, label: track.name })),
  ]

  const patchFilters = (patch: Partial<CampaignFilters>) =>
    setFilters((current) => ({ ...current, ...patch, pageNumber: 1 }))

  const clearFilters = () => setFilters({ pageNumber: 1 })

  const goToPage = (pageNumber: number) =>
    setFilters((current) => ({ ...current, pageNumber: Math.max(1, pageNumber) }))

  const hasFilters = Boolean(filters.title || filters.status || filters.trackName)
  const activeFilters: ActiveFilter[] = [
    filters.title && {
      id: 'title',
      label: t('campaigns.campaignTitle'),
      value: filters.title,
      onRemove: () => patchFilters({ title: undefined }),
    },
    filters.trackName && {
      id: 'track',
      label: t('campaigns.track'),
      value: filters.trackName,
      onRemove: () => patchFilters({ trackName: undefined }),
    },
  ].filter((item): item is ActiveFilter => Boolean(item))
  const pageNumber = filters.pageNumber
  const items = campaignsQuery.data?.items ?? []

  return (
    <section className="space-y-4">
      <PageHeader
        icon={Megaphone}
        breadcrumb={t('campaigns.breadcrumb')}
        title={t('campaigns.title')}
        description={t('campaigns.subtitle')}
        actions={
          access.can('campaigns.create') ? (
            <Link to={paths.campaignsNew} className={buttonVariants()}>
              <Plus aria-hidden="true" />
              {t('campaigns.create')}
            </Link>
          ) : null
        }
      />

      <ListCard>
        <div
          role="tablist"
          aria-label={t('campaigns.status')}
          className="flex gap-1 overflow-x-auto border-b border-border px-3 pt-2"
        >
          {statusOptions.map((option) => {
            const active = (filters.status ?? '') === option.value
            return (
              <button
                key={option.value || 'all'}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() =>
                  patchFilters({
                    status: (option.value || undefined) as CampaignStatus | undefined,
                  })
                }
                className={`-mb-px shrink-0 whitespace-nowrap border-b-2 px-2.5 pb-2 pt-1 text-[13px] transition-colors ${
                  active
                    ? 'border-primary font-semibold text-foreground'
                    : 'border-transparent text-muted-foreground hover:text-foreground'
                }`}
              >
                {option.value ? option.label : t('campaigns.allStatuses')}
              </button>
            )
          })}
        </div>

        <ListToolbar
          end={
            campaignsQuery.data && (
              <span className="text-xs text-muted-foreground">
                {t('campaigns.pageCount', { count: items.length })}
              </span>
            )
          }
        >
          <span title={t('campaigns.titleExactHint')} className="contents">
            <ToolbarSearch
              value={filters.title ?? ''}
              onChange={(title) => patchFilters({ title: title || undefined })}
              placeholder={t('campaigns.searchPlaceholder')}
            />
          </span>
          <Select
            value={filters.trackName ?? ''}
            onValueChange={(trackName) => patchFilters({ trackName: trackName || undefined })}
            options={trackOptions}
            disabled={lookupsQuery.isLoading || lookupsQuery.isError}
            aria-label={t('campaigns.track')}
            className="h-8 w-full text-[13px] sm:w-48"
          />
        </ListToolbar>

        <FilterChips filters={activeFilters} onClearAll={clearFilters} />
        {lookupsQuery.isError && (
          <p role="alert" className="border-b border-border px-3 py-2 text-xs text-destructive">
            {t('campaigns.lookupsError')}
          </p>
        )}

        {campaignsQuery.isLoading ? (
          <TableSkeleton rows={6} columns={5} />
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
              pageNumber > 1 || hasFilters ? (
                <div className="flex flex-wrap justify-center gap-2">
                  {pageNumber > 1 && (
                    <Button type="button" size="sm" onClick={() => goToPage(pageNumber - 1)}>
                      {t('pagination.previous')}
                    </Button>
                  )}
                  {hasFilters && (
                    <Button type="button" variant="outline" size="sm" onClick={clearFilters}>
                      {t('campaigns.clearFilters')}
                    </Button>
                  )}
                </div>
              ) : null
            }
          />
        ) : (
          <>
            {/* التمرير الأفقي للشاشات الصغيرة فقط: على الشاشات الكبيرة نتركه visible
                حتى لا تُقص قائمة الحالة المنسدلة في الصفوف الأخيرة */}
            <div
              className={`relative overflow-x-auto transition-opacity lg:overflow-visible ${campaignsQuery.isFetching ? 'opacity-60' : ''}`}
            >
              <table className="ws-table min-w-[760px]">
                <thead>
                  <tr>
                    <th scope="col">{t('campaigns.campaignTitle')}</th>
                    <th scope="col">{t('campaigns.track')}</th>
                    <th scope="col" className="w-36">
                      {t('campaigns.budget')}
                    </th>
                    <th scope="col" className="w-48">
                      {t('campaigns.status')}
                    </th>
                    <th scope="col" className="w-20">
                      <span className="sr-only">{t('campaigns.actions')}</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((campaign) => (
                    <CampaignRow
                      key={campaign.id}
                      campaign={campaign}
                      canChangeStatus={canChangeStatus}
                    />
                  ))}
                </tbody>
              </table>
            </div>

            <Pagination
              pageNumber={pageNumber}
              hasNextPage={Boolean(campaignsQuery.data?.page.hasNextPage)}
              isFetching={campaignsQuery.isFetching}
              onPrevious={() => goToPage(pageNumber - 1)}
              onNext={() => goToPage(pageNumber + 1)}
            />
          </>
        )}
      </ListCard>
    </section>
  )
}

function CampaignRow({
  campaign,
  canChangeStatus,
}: {
  campaign: CampaignListItem
  canChangeStatus: boolean
}) {
  const { t } = useTranslation()
  const formatBudget = useBudgetFormatter()
  const title = campaign.title || t('campaigns.untitled')

  return (
    <tr>
      <td>
        <div className="flex items-center gap-2.5">
          <span className="grid size-6 shrink-0 place-items-center rounded-md bg-muted text-muted-foreground">
            <Megaphone aria-hidden="true" className="size-3.5" />
          </span>
          <Link
            to={paths.campaign(campaign.id)}
            className="truncate font-semibold text-foreground hover:text-primary hover:underline"
            dir="auto"
            title={title}
          >
            {title}
          </Link>
        </div>
      </td>
      <td className="text-foreground/75" dir="auto">
        {campaign.trackName || '—'}
      </td>
      <td className="tabular-nums text-foreground/75">{formatBudget(campaign.budget)}</td>
      <td>
        {canChangeStatus ? (
          <CampaignStatusSelect
            campaignId={campaign.id}
            campaignTitle={title}
            status={campaign.status}
            fallbackLabel={campaign.statusLabel}
          />
        ) : (
          <CampaignStatusBadge status={campaign.status} fallbackLabel={campaign.statusLabel} />
        )}
      </td>
      <td className="text-end">
        <Link
          to={paths.campaign(campaign.id)}
          className={buttonVariants({ variant: 'ghost', size: 'sm' })}
        >
          {t('actions.view')}
        </Link>
      </td>
    </tr>
  )
}
