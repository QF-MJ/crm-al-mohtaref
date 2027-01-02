import { useEffect, useMemo, useState } from 'react'
import {
  keepPreviousData,
  useInfiniteQuery,
  useQueries,
  useQuery,
  useQueryClient,
  type InfiniteData,
} from '@tanstack/react-query'
import { useDebouncedValue } from '@/hooks/useDebouncedValue'
import type { LookupItem, LookupPage, PagedLookup } from '../types'
import { getLookupPage, getLookups, getManagedUsers } from './lookups.api'

const STALE_TIME = 5 * 60_000

// Stop looking for the name of a saved id after this many pages
const MAX_NAME_PAGES = 10

/** Departments, tracks, platforms, fields and enums: one shared request. */
export function useLookups(enabled = true) {
  return useQuery({
    queryKey: ['lookups', 'all'],
    queryFn: ({ signal }) => getLookups(signal),
    staleTime: STALE_TIME,
    enabled,
  })
}

function useLookupPages(kind: PagedLookup, search: string, enabled: boolean) {
  return useInfiniteQuery({
    queryKey: ['lookups', kind, 'pages', search],
    queryFn: ({ pageParam, signal }) => getLookupPage(kind, search, pageParam, signal),
    initialPageParam: 1,
    getNextPageParam: (last) => (last.page.hasNextPage ? last.page.pageNumber + 1 : undefined),
    placeholderData: keepPreviousData,
    staleTime: STALE_TIME,
    // Keep visited pages so picked items do not lose their names
    gcTime: Infinity,
    enabled,
  })
}

interface LookupOptionsInput {
  /** Picked ids, their names are resolved even when they are not on a loaded page */
  selectedIds?: string[]
  /** Items whose names the caller already has */
  known?: LookupItem[]
  enabled?: boolean
}

const NO_IDS: string[] = []
const NO_ITEMS: LookupItem[] = []

/** Searchable, paged tag or campaign options. */
export function useLookupOptions(
  kind: PagedLookup,
  { selectedIds = NO_IDS, known = NO_ITEMS, enabled = true }: LookupOptionsInput = {},
) {
  const queryClient = useQueryClient()
  const [query, setQuery] = useState('')
  const typed = query.trim()
  const search = useDebouncedValue(typed, 300)

  const all = useLookupPages(kind, '', enabled)
  const results = useLookupPages(kind, search, enabled)

  const items = useMemo(
    () => results.data?.pages.flatMap((page) => page.items) ?? [],
    [results.data],
  )

  const names = new Map<string, string>()
  for (const [, data] of queryClient.getQueriesData<InfiniteData<LookupPage>>({
    queryKey: ['lookups', kind, 'pages'],
  })) {
    for (const page of data?.pages ?? []) {
      for (const item of page.items) names.set(item.id, item.name)
    }
  }
  for (const item of known) names.set(item.id, item.name)

  const hasUnnamed = selectedIds.some((id) => !names.has(id))
  const canLookFurther =
    hasUnnamed &&
    all.hasNextPage &&
    !all.isFetching &&
    !all.isError &&
    (all.data?.pages.length ?? 0) < MAX_NAME_PAGES
  const { fetchNextPage: fetchNextOfAll } = all

  useEffect(() => {
    if (canLookFurther) void fetchNextOfAll()
  }, [canLookFurther, fetchNextOfAll])

  return {
    items,
    /** Picked items whose names are known, in the order they were picked */
    selected: selectedIds.flatMap((id): LookupItem[] => {
      const name = names.get(id)
      return name === undefined ? [] : [{ id, name }]
    }),
    nameOf: (id: string | undefined) => (id ? names.get(id) : undefined),
    query,
    onQueryChange: setQuery,
    /** True while the shown items do not match the typed text yet */
    isSearching: typed !== search || results.isPlaceholderData,
    isLoading: results.isLoading,
    isError: results.isError,
    retry: () => void results.refetch(),
    hasMore: results.hasNextPage,
    loadMore: () => void results.fetchNextPage(),
    isLoadingMore: results.isFetchingNextPage,
  }
}

export type LookupOptions = ReturnType<typeof useLookupOptions>

/** Campaigns with exactly these titles, for responses that carry a title but no id. */
export function useCampaignsByTitle(titles: string[], enabled = true) {
  return useQueries({
    queries: titles.map((title) => ({
      queryKey: ['lookups', 'campaigns', 'title', title],
      queryFn: async ({ signal }: { signal: AbortSignal }) => {
        const { items } = await getLookupPage('campaigns', title, 1, signal)
        return items.filter((item) => item.name.trim() === title)
      },
      staleTime: STALE_TIME,
      enabled,
    })),
    combine: (results) => ({
      data: results.flatMap((result) => result.data ?? []),
      isPending: results.some((result) => result.isPending),
      isFetching: results.some((result) => result.isFetching),
      error: results.find((result) => result.isError)?.error ?? null,
      refetch: () => results.forEach((result) => void result.refetch()),
    }),
  })
}

/** Users managed by the current manager, optionally in one department. */
export function useManagedUsers(
  managerId: string | undefined,
  enabled = true,
  departmentId?: string,
) {
  return useQuery({
    queryKey: ['lookups', 'managed-users', managerId, departmentId ?? ''],
    queryFn: ({ signal }) => {
      if (!managerId) {
        throw new Error('A manager ID is required')
      }
      return getManagedUsers(managerId, departmentId, signal)
    },
    staleTime: STALE_TIME,
    enabled: enabled && Boolean(managerId),
  })
}
