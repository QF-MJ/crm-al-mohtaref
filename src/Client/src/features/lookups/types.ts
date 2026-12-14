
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

// GET /api/lookups returns only the requested groups.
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

    /** Fields used to configure sheet text questions. */
    fields?: LookupField[] | null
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
    | 'Fields'
