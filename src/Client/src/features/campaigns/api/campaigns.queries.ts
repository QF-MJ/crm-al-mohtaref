import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
  type QueryClient,
} from '@tanstack/react-query'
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
  CampaignStatus,
  CreateCampaignRequest,
  UpdateCampaignRequest,
} from '../types'

export const campaignKeys = {
  all: ['campaigns'] as const,
  list: (filters: CampaignFilters) => ['campaigns', 'list', filters] as const,
  detail: (campaignId: string) => ['campaigns', 'detail', campaignId] as const,
}

// The campaign pickers read from the lookups, which have their own cache
const refreshCampaigns = (queryClient: QueryClient) =>
  Promise.all([
    queryClient.invalidateQueries({ queryKey: campaignKeys.all }),
    queryClient.invalidateQueries({ queryKey: ['lookups', 'campaigns'] }),
  ])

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
    // الحالة تظهر في القائمة وفي التفاصيل، فنحدّث كل استعلامات الحملات
    onSuccess: () => refreshCampaigns(queryClient),
  })
}

export function useUpdateCampaign(campaignId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (body: UpdateCampaignRequest) => updateCampaign(campaignId, body),
    onSuccess: () => refreshCampaigns(queryClient),
  })
}

// ربط الملف يغيّر الحالة إلى "قيد التنفيذ"، فنحدّث القائمة والتفاصيل معاً
export function useUpdateCampaignSpreadsheet(campaignId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (url: string) => updateCampaignSpreadsheet(campaignId, url),
    onSuccess: () => refreshCampaigns(queryClient),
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
    onSuccess: () => refreshCampaigns(queryClient),
  })
}
