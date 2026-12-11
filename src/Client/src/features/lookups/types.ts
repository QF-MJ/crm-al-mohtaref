/** معرّفات القوائم Guid كما يرسلها الباك */
export type LookupId = string

export interface LookupItem {
  id: LookupId
  name: string
}

// GET /api/lookups يعيد فقط المجموعات المطلوبة في include
export interface LookupsResponse {
  departments?: LookupItem[] | null
  roles?: LookupItem[] | null
  tracks?: LookupItem[] | null
  leadStatuses?: LookupItem[] | null
  tags?: LookupItem[] | null
  campaigns?: LookupItem[] | null
  // غير مدعومة في الباك بعد (LookupType فيه Departments و Tracks و Tags و Campaigns): متوفرة في الـ mock فقط
  campaignStatuses?: LookupItem[] | null
  platforms?: LookupItem[] | null
  /** حقول النظام التي تُكتب فيها إجابات الأسئلة النصية (Field.DisplayName) */
  fields?: LookupItem[] | null
}

// CampaignStatuses غير مدعومة في الباك (حالات الحملة enum ثابت في الواجهة)؛ Platforms مدعومة
export type LookupType =
  | 'Departments'
  | 'Roles'
  | 'Tracks'
  | 'LeadStatuses'
  | 'Tags'
  | 'Campaigns'
  | 'CampaignStatuses'
  | 'Platforms'
  | 'Fields'
