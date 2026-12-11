import { api } from '@/api/client'
import { statusFromArabicName } from '../lib/campaignStatus'
import {
  CAMPAIGN_STATUSES,
  type CampaignDetails,
  type CampaignDetailsDto,
  type CampaignFilters,
  type CampaignListItemDto,
  type CampaignListItem,
  type CampaignStatus,
  type CampaignsPage,
  type CampaignsPageDto,
  type CreateCampaignRequest,
  type UpdateCampaignRequest,
} from '../types'

// GET /api/campaigns?PageNumber&Title&TrackName&CampaignStatus → CampaignsPageDto { items, page }
// الباك يقص الصفحة ويحسب hasNextPage بنفسه (CampaignRepository.GetAllAsync)
export function getCampaigns(filters: CampaignFilters, signal?: AbortSignal) {
  return api
    .get<CampaignsPageDto>('/campaigns', {
      params: {
        pageNumber: filters.pageNumber,
        title: filters.title,
        trackName: filters.trackName,
        campaignStatus: filters.status,
      },
      signal,
    })
    .then((response): CampaignsPage => {
      const data = response.data
      return {
        items: Array.isArray(data?.items) ? data.items.map(toListItem) : [],
        page: {
          pageNumber: data?.page?.pageNumber ?? filters.pageNumber,
          hasNextPage: Boolean(data?.page?.hasNextPage),
        },
      }
    })
}

// POST /api/campaigns (CreateCampaignRequest) → 201 + معرّف الحملة الجديدة
// مدير التسويق أو مدير الإدارة؛ الحالة تبدأ New دائماً؛ 409 إذا كان العنوان مستخدماً
export function createCampaign(body: CreateCampaignRequest) {
  return api.post<string>('/campaigns', body).then((response) => String(response.data))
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
    spreadsheetId: dto?.spreadsheetId?.trim() ?? '',
    sheets: Array.isArray(dto?.sheets)
      ? dto.sheets
          .filter((sheet) => sheet?.id)
          .map((sheet) => ({ id: String(sheet.id), name: sheet.name?.trim() ?? '' }))
      : [],
  }
}
