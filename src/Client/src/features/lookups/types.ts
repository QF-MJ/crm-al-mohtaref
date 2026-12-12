/** معرّفات القوائم Guid كما يرسلها الباك */
export type LookupId = string

export interface LookupItem {
  id: LookupId
  name: string
}

/** LookupFieldDto: target is null for fields with no target; undefined if the API does not send it. */
export interface LookupField extends LookupItem {
  target?: 'Student' | 'Contact' | 'None' | null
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
  /** حقول الحفظ لأسئلة الشيت النصية (Field.DisplayName) */
  fields?: LookupField[] | null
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
