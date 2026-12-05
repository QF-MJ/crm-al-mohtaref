import { api } from '@/api/client'
import type { LookupItem, LookupType, LookupsResponse } from '../types'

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
    issues: data.issues ?? firstArray(raw, ['Issues']),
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

// GET /lookups/tasks/active?type=Campaign: المهام غير المكتملة من نوع معيّن (للمهمة الأم).
// النوع "حملة" لمدير التسويق أو مدير الإدارة فقط، وإلا 403.
export function getActiveTasks(type: string, signal?: AbortSignal) {
  return api
    .get<LookupItem[]>('/lookups/tasks/active', { params: { type }, signal })
    .then((response) => (Array.isArray(response.data) ? response.data : []))
}
