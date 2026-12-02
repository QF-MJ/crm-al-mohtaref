import { api } from '@/api/client'
import { statusFromArabicName } from '../lib/campaignStatus'
import {
  CAMPAIGN_STATUSES,
  type CampaignDetails,
  type CampaignDetailsDto,
  type CampaignFilters,
  type CampaignListItem,
  type CampaignListItemDto,
  type CampaignStatus,
  type CampaignsPage,
  type UpdateCampaignRequest,
} from '../types'

// حجم الصفحة في الباك (PaginationSettings.PageSize).
// CampaignRepository.GetAll يجلب PageSize + 1 صفاً ولا يقص الزائد:
// وجود الصف رقم 21 يعني أن هناك صفحة تالية، فنستنتج hasNextPage منه ونخفيه.
const PAGE_SIZE = 20

// GET /api/campaigns?PageNumber&Title&TrackName&CampaignStatus → CampaignListItemDto[]
export function getCampaigns(filters: CampaignFilters, signal?: AbortSignal) {
  return api
    .get<CampaignListItemDto[] | { items?: CampaignListItemDto[] }>('/campaigns', {
      params: {
        pageNumber: filters.pageNumber,
        title: filters.title,
        trackName: filters.trackName,
        campaignStatus: filters.status,
      },
      signal,
    })
    .then((response): CampaignsPage => {
      // نقبل أيضاً { items } إن غيّر الباك الشكل لاحقاً إلى صفحة مثل المستخدمين
      const raw = Array.isArray(response.data) ? response.data : (response.data?.items ?? [])
      return {
        items: raw.slice(0, PAGE_SIZE).map(toListItem),
        page: { pageNumber: filters.pageNumber, hasNextPage: raw.length > PAGE_SIZE },
      }
    })
}

// GET /api/campaigns/{id} → CampaignDto
export function getCampaign(campaignId: string, signal?: AbortSignal) {
  return api
    .get<CampaignDetailsDto>(`/campaigns/${encodeURIComponent(campaignId)}`, { signal })
    .then((response) => toDetails(response.data))
}

// PUT /api/campaigns/{id} (UpdateCampaignRequest) → 204
// مدير التسويق أو مدير الإدارة؛ 409 إذا كان العنوان مستخدماً أو أزيلت منصة لها عملاء محتملون
export function updateCampaign(campaignId: string, body: UpdateCampaignRequest) {
  return api.put<void>(`/campaigns/${encodeURIComponent(campaignId)}`, body).then(() => undefined)
}

// PATCH /api/campaigns/{id}/status { status: "Approved" } → 204
// مسموح لمدير التسويق أو مدير الإدارة فقط (UpdateCampaignStatusCommand)
export function updateCampaignStatus(campaignId: string, status: CampaignStatus) {
  return api
    .patch<void>(`/campaigns/${encodeURIComponent(campaignId)}/status`, { status })
    .then(() => undefined)
}

function toListItem(dto: CampaignListItemDto): CampaignListItem {
  return {
    id: String(dto?.id ?? ''),
    title: dto?.title?.trim() ?? '',
    budget: typeof dto?.budget === 'number' ? dto.budget : null,
    trackName: dto?.trackName?.trim() ?? '',
    status: statusFromArabicName(dto?.campaignStatus),
    statusLabel: dto?.campaignStatus?.trim() ?? '',
  }
}

const isStatus = (value: unknown): value is CampaignStatus =>
  typeof value === 'string' && (CAMPAIGN_STATUSES as readonly string[]).includes(value)

function toDetails(dto: CampaignDetailsDto): CampaignDetails {
  const base = toListItem(dto)
  return {
    ...base,
    // قيمة الـ enum من الباك أدق من استنتاجها من الاسم العربي
    status: isStatus(dto?.status) ? dto.status : base.status,
    trackId: dto?.trackId ? String(dto.trackId) : '',
    platforms: Array.isArray(dto?.platforms)
      ? dto.platforms
          .filter((platform) => platform?.id)
          .map((platform) => ({ id: String(platform.id), name: platform.name ?? '' }))
      : [],
    description: dto?.description?.trim() ?? '',
    url: dto?.url?.trim() ?? '',
    createdByUserFullName: dto?.createdByUserFullName?.trim() ?? '',
    platformsNames: Array.isArray(dto?.platformsNames)
      ? dto.platformsNames.filter((name): name is string => Boolean(name?.trim()))
      : [],
  }
}
