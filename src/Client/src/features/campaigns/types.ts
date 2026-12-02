import type { PageInfo } from '@/types/common'

// الأشكال هنا مطابقة للباك الفعلي (CampaignsController و DTOs في فرع get-campaign)،
// وليس لملف الـ yaml القديم.

/**
 * CampaignStatus enum في الباك (Domain/Enums/CampaignStatus).
 * الطلبات تُرسل الاسم الإنجليزي (JsonStringEnumConverter في Program.cs)،
 * أما الردود فتعيد الاسم العربي فقط (CampaignStatusExtensions.ToArabicName).
 */
export const CAMPAIGN_STATUSES = [
  'New',
  'Approved',
  'InProgress',
  'Completed',
  'NeedsModification',
  'Cancelled',
  'Rejected',
] as const

export type CampaignStatus = (typeof CAMPAIGN_STATUSES)[number]

/** CampaignListItemDto كما يعيده GET /api/campaigns (مصفوفة عادية بدون معلومات صفحة) */
export interface CampaignListItemDto {
  id: string
  title: string | null
  budget: number | null
  trackName: string | null
  /** الاسم العربي للحالة */
  campaignStatus: string | null
}

/** CampaignDto كما يعيده GET /api/campaigns/{id} */
export interface CampaignDetailsDto extends CampaignListItemDto {
  description: string | null
  url: string | null
  createdByUserFullName: string | null
  platformsNames: string[] | null
}

/** شكل الواجهة بعد التطبيع: الحالة محوّلة إلى قيمة الـ enum */
export interface CampaignListItem {
  id: string
  title: string
  budget: number | null
  trackName: string
  /** null إذا أرسل الباك اسماً لا نعرفه */
  status: CampaignStatus | null
  /** النص كما أرسله الباك، يُعرض إن لم نتعرف على الحالة */
  statusLabel: string
}

export interface CampaignDetails extends CampaignListItem {
  description: string
  url: string
  createdByUserFullName: string
  platformsNames: string[]
}

export interface CampaignsPage {
  items: CampaignListItem[]
  page: PageInfo
}

/** GetCampaignsRequest: كل الفلاتر اختيارية وتُجمع بـ AND */
export interface CampaignFilters {
  pageNumber: number
  /** الباك يطابق العنوان كاملاً، وليس جزءاً منه */
  title?: string
  /** اسم المسار كما في lookups: الباك يفلتر بالاسم (TrackName) وليس بالمعرّف */
  trackName?: string
  status?: CampaignStatus
}
