import { api } from '@/api/client'
import type { LookupField, LookupItem, LookupType, LookupsResponse } from '../types'

// نتحمّل اختلاف أسماء الحقول القادمة من الباك (camelCase/PascalCase/أسماء بديلة)
function firstArray(source: Record<string, unknown>, keys: string[]): LookupItem[] | undefined {
  for (const key of keys) {
    const value = source[key]
    if (Array.isArray(value)) return value as LookupItem[]
  }
  return undefined
}

function normalizeLookups(data: LookupsResponse): LookupsResponse {
  const raw = data as Record<string, unknown>
  return {
    departments: data.departments ?? firstArray(raw, ['Departments']),
    tracks: data.tracks ?? firstArray(raw, ['Tracks']),
    tags: data.tags ?? firstArray(raw, ['Tags', 'tagList', 'tagsList']),
    campaigns: data.campaigns ?? firstArray(raw, ['Campaigns']),
    campaignStatuses: data.campaignStatuses ?? firstArray(raw, ['CampaignStatuses']),
    platforms: data.platforms ?? firstArray(raw, ['Platforms']),
    fields: normalizeFields(data.fields ?? firstArray(raw, ['Fields'])),
  }
}

const FIELD_TARGETS = ['Student', 'Contact', 'None'] as const

function normalizeFields(items: LookupItem[] | undefined): LookupField[] | undefined {
  return items?.map((item) => {
    const raw = item as LookupItem & { target?: unknown; Target?: unknown }
    const value = raw.target !== undefined ? raw.target : raw.Target
    const target =
      value === undefined
        ? undefined
        : FIELD_TARGETS.find((name) => name === value) ?? null
    return { id: item.id, name: item.name, target }
  })
}

export function getLookups(include: LookupType[], signal?: AbortSignal) {
  return api
    .get<LookupsResponse>('/lookups', {
      // لا نرسل include فارغاً: الباك يفشل عندها، والقيمة الافتراضية عنده غير معرّفة
      params: include.length > 0 ? { include } : undefined,
      paramsSerializer: { indexes: null },
      signal,
    })
    .then((response) => normalizeLookups(response.data))
}
