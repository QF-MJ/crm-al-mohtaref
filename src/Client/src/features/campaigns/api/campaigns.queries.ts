import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  createCampaign,
  getCampaign,
  getCampaigns,
  updateCampaign,
  updateCampaignStatus,
} from './campaigns.api'
import type {
  CampaignFilters,
  CampaignStatus,
  CreateCampaignRequest,
  UpdateCampaignRequest,
} from '../types'

export const campaignKeys = {
  all: ['campaigns'] as const,
  list: (filters: CampaignFilters) => ['campaigns', 'list', filters] as const,
  detail: (campaignId: string) => ['campaigns', 'detail', campaignId] as const,
}

export function useCampaigns(filters: CampaignFilters) {
  return useQuery({
    queryKey: campaignKeys.list(filters),
    queryFn: ({ signal }) => getCampaigns(filters, signal),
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
    // الحالة تظهر في القائمة وفي التفاصيل، فنحدّث كل استعلامات الحملات
    onSuccess: () => queryClient.invalidateQueries({ queryKey: campaignKeys.all }),
  })
}

export function useUpdateCampaign(campaignId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (body: UpdateCampaignRequest) => updateCampaign(campaignId, body),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: campaignKeys.all }),
  })
}

export function useCreateCampaign() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (body: CreateCampaignRequest) => createCampaign(body),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: campaignKeys.all }),
  })
}
