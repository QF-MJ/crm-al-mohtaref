/** Lookup IDs are GUIDs returned by the backend. */
export type LookupId = string

export interface LookupItem {
  id: LookupId
  name: string
}

/** LookupFieldDto: target is null for fields with no target. */
export interface LookupField extends LookupItem {
  target?: 'Student' | 'Contact' | 'None' | null
}

/** EnumItemDto: requests send `name`, `arabicName` is the label. */
export interface EnumItem {
  id: number
  name: string
  arabicName: string
}

/** GET /api/lookups. Tags and campaigns have their own paged endpoints. */
export interface LookupsResponse {
  departments: LookupItem[]
  tracks: LookupItem[]
  platforms: LookupItem[]
  /** Fields used to configure sheet text questions. */
  fields: LookupField[]

  campaignStatuses: EnumItem[]
  contactStatuses: EnumItem[]
  issueEscalationLevels: EnumItem[]
  issueStatuses: EnumItem[]
  issueTypes: EnumItem[]
  leadStatuses: EnumItem[]
  noteSources: EnumItem[]
  paymentStatuses: EnumItem[]
  questionTargets: EnumItem[]
  questionTypes: EnumItem[]
  roles: EnumItem[]
  taskStatuses: EnumItem[]
  taskTypes: EnumItem[]
}

/** Lookups that are searched on the server and loaded page by page. */
export type PagedLookup = 'tags' | 'campaigns'

export interface LookupPage {
  items: LookupItem[]
  page: { pageNumber: number; hasNextPage: boolean }
}
