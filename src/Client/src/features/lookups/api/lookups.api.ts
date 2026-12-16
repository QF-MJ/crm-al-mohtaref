
import { api } from '@/api/client'
import type {
    LookupField,
    LookupItem,
    LookupType,
    LookupsResponse,
} from '../types'

// Campaigns and Issues use title in the backend DTO.
// Normalize all lookup items to the frontend name property.
type RawLookupItem = {
    id: LookupItem['id']
    name?: string | null
    title?: string | null
}

type RawLookupField = RawLookupItem & {
    target?: unknown
    Target?: unknown
}

const toLookupItem = (item: RawLookupItem): LookupItem => ({
    id: item.id,
    name: item.name ?? item.title ?? '',
})

// Supports camelCase and PascalCase API responses.
function firstArray(
    source: Record<string, unknown>,
    keys: string[],
): LookupItem[] | undefined {
    for (const key of keys) {
        const value = source[key]

        if (Array.isArray(value)) {
            return (value as RawLookupItem[]).map(toLookupItem)
        }
    }

    return undefined
}

const FIELD_TARGETS = ['Student', 'Contact', 'None'] as const

function normalizeFields(items: unknown): LookupField[] | undefined {
    if (!Array.isArray(items)) return undefined

    return (items as RawLookupField[]).map((item) => {
        const value = item.target !== undefined ? item.target : item.Target

        const target =
            value === undefined
                ? undefined
                : FIELD_TARGETS.find((name) => name === value) ?? null

        return {
            ...toLookupItem(item),
            target,
        }
    })
}

function normalizeLookups(data: LookupsResponse): LookupsResponse {
    const raw = data as Record<string, unknown>

    return {
        departments: firstArray(raw, ['departments', 'Departments']),
        roles: firstArray(raw, ['roles', 'Roles']),
        tracks: firstArray(raw, ['tracks', 'Tracks']),
        leadStatuses: firstArray(raw, ['leadStatuses', 'LeadStatuses']),
        tags: firstArray(raw, [
            'tags',
            'Tags',
            'tagList',
            'tagsList',
        ]),
        campaigns: firstArray(raw, ['campaigns', 'Campaigns']),
        issues: firstArray(raw, ['issues', 'Issues']),
        campaignStatuses: firstArray(raw, [
            'campaignStatuses',
            'CampaignStatuses',
        ]),
        platforms: firstArray(raw, ['platforms', 'Platforms']),
        fields: normalizeFields(raw.fields ?? raw.Fields),
    }
}

export function getLookups(include: LookupType[], signal?: AbortSignal) {
    return api
        .get<LookupsResponse>('/lookups', {
            params: include.length > 0 ? { include } : undefined,
            paramsSerializer: { indexes: null },
            signal,
        })
        .then((response) => normalizeLookups(response.data))
}

// GET /lookups/managers/{managerId}/users
export function getManagedUsers(managerId: string, signal?: AbortSignal) {
    return api
        .get<LookupItem[]>(
            `/lookups/managers/${encodeURIComponent(managerId)}/users`,
            { signal },
        )
        .then((response) => response.data)
}
