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

/** عنصر من items في GET /api/campaigns */
export interface CampaignListItemDto {
  id: string
  title: string | null
  budget: number | null
  trackName: string | null
  /** الاسم العربي للحالة */
  campaignStatus: string | null
}

export interface CampaignPlatform {
  id: string
  name: string
}

/** CampaignDto كما يعيده GET /api/campaigns/{id} */
export interface CampaignDetailsDto extends CampaignListItemDto {
  description: string | null
  url: string | null
  createdByUserFullName: string | null
  platformsNames: string[] | null
  // أضيفت في الباك لتعبئة فورم التعديل (قد تغيب في نسخ أقدم من الباك)
  trackId?: string | null
  status?: CampaignStatus | null
  platforms?: CampaignPlatform[] | null
  /** معرّف ملف Google Sheets المربوط بالحملة (PATCH /campaigns/{id}/spreadsheet) */
  spreadsheetId?: string | null
  /** تبويبات الملف بعد المزامنة (POST /campaigns/{id}/sheets/sync)، null قبلها */
  sheets?: CampaignSheet[] | null
}

/** CampaignSheetDto: تبويب من ملف Google Sheets المربوط بالحملة */
export interface CampaignSheet {
  id: string
  name: string
}

/** GET /api/campaigns → CampaignsPageDto */
export interface CampaignsPageDto {
  items: CampaignListItemDto[] | null
  page: PageInfo | null
}

/**
 * جسم POST /api/campaigns (CreateCampaignRequest).
 * لا حالة هنا: الباك ينشئ الحملة بحالة New (حقل StatusId في الـ request غير مستخدم).
 */
export interface CreateCampaignRequest {
  title: string
  description: string
  trackId: string
  url: string
  budget: number
  platformIds: string[]
}

/** جسم PUT /api/campaigns/{id} (UpdateCampaignRequest) */
export interface UpdateCampaignRequest {
  title: string
  description: string
  status: CampaignStatus
  trackId: string
  url: string
  budget: number
  platformIds: string[]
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
  /** '' إذا لم يرسله الباك */
  trackId: string
  platforms: CampaignPlatform[]
  /** '' إذا لم يُربط ملف بعد */
  spreadsheetId: string
  sheets: CampaignSheet[]
}

export interface CampaignsPage {
  items: CampaignListItem[]
  page: PageInfo
}

/** GetCampaignsRequest: كل الفلاتر اختيارية وتُجمع بـ AND */
export interface CampaignFilters {
  pageNumber: number
  /** مطابقة جزئية (Contains) على العنوان */
  title?: string
  /** اسم المسار كما في lookups: الباك يفلتر بالاسم (TrackName) وليس بالمعرّف */
  trackName?: string
  status?: CampaignStatus
}
