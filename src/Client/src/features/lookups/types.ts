/** معرّفات القوائم Guid كما يرسلها الباك */
export type LookupId = string

export interface LookupItem {
  id: LookupId
  name: string
}
export interface LookupsResponse {
    departments?: LookupItem[] | null
    roles?: LookupItem[] | null
    tracks?: LookupItem[] | null
    leadStatuses?: LookupItem[] | null
    tags?: LookupItem[] | null
    campaigns?: LookupItem[] | null
    campaignStatuses?: LookupItem[] | null
    platforms?: LookupItem[] | null
    issues?: LookupItem[] | null
}
export type LookupType =
    | 'Departments'
    | 'Roles'
    | 'Tracks'
    | 'LeadStatuses'
    | 'Tags'
    | 'Campaigns'
    | 'CampaignStatuses'
    | 'Platforms'
    | 'Issues'
