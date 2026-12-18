import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  createCampaign,
  getCampaign,
  getCampaigns,
  syncCampaignSheets,
  updateCampaign,
  updateCampaignSpreadsheet,
  updateCampaignStatus,
} from './campaigns.api'
import type {
  CampaignFilters,
  CampaignListItem,
  CampaignStatus,
  CreateCampaignRequest,
  UpdateCampaignRequest,
} from '../types'

export const campaignKeys = {
  all: ['campaigns'] as const,
  list: (filters: CampaignFilters) => ['campaigns', 'list', filters] as const,
  detail: (campaignId: string) => ['campaigns', 'detail', campaignId] as const,
}

export function useCampaigns(filters: CampaignFilters, enabled = true) {
  return useQuery({
    queryKey: campaignKeys.list(filters),
    queryFn: ({ signal }) => getCampaigns(filters, signal),
    enabled,
    // نبقي الصفحة الحالية ظاهرة أثناء تحميل الصفحة التالية
    placeholderData: keepPreviousData,
  })
}

export function useCampaign(campaignId?: string) {
  return useQuery({
    queryKey: campaignKeys.detail(campaignId ?? ''),
    queryFn: ({ signal }) => getCampaign(campaignId!, signal),
    enabled: Boolean(campaignId),
  })
}

export function useUpdateCampaignStatus() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ campaignId, status }: { campaignId: string; status: CampaignStatus }) =>
      updateCampaignStatus(campaignId, status),
    // Optimistic: the badge flips at once in lists and details, and rolls back on failure
    onMutate: async ({ campaignId, status }) => {
      await queryClient.cancelQueries({ queryKey: campaignKeys.all })
      const snapshot = queryClient.getQueriesData({ queryKey: campaignKeys.all })
      queryClient.setQueriesData<unknown>({ queryKey: campaignKeys.all }, (data: unknown) => {
        if (!data || typeof data !== 'object') return data
        if ('items' in data && Array.isArray((data as { items: unknown }).items)) {
          const page = data as { items: CampaignListItem[] }
          return {
            ...page,
            items: page.items.map((item) => (item.id === campaignId ? { ...item, status } : item)),
          }
        }
        const detail = data as Partial<CampaignListItem>
        return detail.id === campaignId ? { ...detail, status } : data
      })
      return { snapshot }
    },
    onError: (_error, _variables, context) => {
      context?.snapshot.forEach(([key, data]) => queryClient.setQueryData(key, data))
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: campaignKeys.all }),
  })
}

export function useUpdateCampaign(campaignId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (body: UpdateCampaignRequest) => updateCampaign(campaignId, body),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: campaignKeys.all }),
  })
}

// ربط الملف يغيّر الحالة إلى "قيد التنفيذ"، فنحدّث القائمة والتفاصيل معاً
export function useUpdateCampaignSpreadsheet(campaignId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (url: string) => updateCampaignSpreadsheet(campaignId, url),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: campaignKeys.all }),
  })
}

// المزامنة تضيف شيتات إلى تفاصيل الحملة فقط
export function useSyncCampaignSheets(campaignId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: () => syncCampaignSheets(campaignId),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: campaignKeys.detail(campaignId) }),
  })
}

export function useCreateCampaign() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (body: CreateCampaignRequest) => createCampaign(body),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: campaignKeys.all }),
  })
}
