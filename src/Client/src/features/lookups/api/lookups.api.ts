import { api } from '@/api/client'
import type { LookupItem, LookupType, LookupsResponse } from '../types'

// LookupItemDto في الباك: { id, name } للأقسام والمسارات والوسوم، و { id, title } للحملات والمشاكل.
// نوحّدها هنا إلى name حتى تعمل كل القوائم المنسدلة بنفس الشكل.
type RawLookupItem = { id: LookupItem['id']; name?: string | null; title?: string | null }

const toLookupItem = (item: RawLookupItem): LookupItem => ({
  id: item.id,
  name: item.name ?? item.title ?? '',
})

// نتحمّل اختلاف أسماء الحقول القادمة من الباك (camelCase/PascalCase/أسماء بديلة)
function firstArray(source: Record<string, unknown>, keys: string[]): LookupItem[] | undefined {
  for (const key of keys) {
    const value = source[key]
    if (Array.isArray(value)) return (value as RawLookupItem[]).map(toLookupItem)
  }
  return undefined
}

function normalizeLookups(data: LookupsResponse): LookupsResponse {
  const raw = data as Record<string, unknown>
  return {
    departments: firstArray(raw, ['departments', 'Departments']),
    tracks: firstArray(raw, ['tracks', 'Tracks']),
    tags: firstArray(raw, ['tags', 'Tags', 'tagList', 'tagsList']),
    campaigns: firstArray(raw, ['campaigns', 'Campaigns']),
    issues: firstArray(raw, ['issues', 'Issues']),
  }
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

// GET /lookups/managers/{managerId}/users: مستخدمو الأقسام التي يديرها المدير (والمدير نفسه).
// الباك يسمح فقط بطلب المستخدم الحالي (managerId = معرّفه)، وإلا 403.
export function getManagedUsers(managerId: string, signal?: AbortSignal) {
  return api
    .get<LookupItem[]>(`/lookups/managers/${encodeURIComponent(managerId)}/users`, { signal })
    .then((response) => response.data)
}
