import { api } from '@/api/client'
import type { LookupItem, LookupPage, LookupsResponse, PagedLookup } from '../types'

// LookupItemDto: campaigns use title, everything else uses name.
interface LookupItemDto {
  id: string
  name?: string | null
  title?: string | null
}

interface LookupPageDto {
  items: LookupItemDto[]
  page: LookupPage['page']
}

const toLookupItem = (item: LookupItemDto): LookupItem => ({
  id: item.id,
  name: item.name ?? item.title ?? '',
})

// The backend rejects longer search text
const SEARCH_MAX = 100

const SEARCH_PARAM: Record<PagedLookup, string> = { tags: 'name', campaigns: 'title' }

/** GET /api/lookups */
export function getLookups(signal?: AbortSignal) {
  return api.get<LookupsResponse>('/lookups', { signal }).then((response) => response.data)
}

/** GET /api/lookups/tags?name&pageNumber and GET /api/lookups/campaigns?title&pageNumber */
export function getLookupPage(
  kind: PagedLookup,
  search: string,
  pageNumber: number,
  signal?: AbortSignal,
): Promise<LookupPage> {
  const text = search.trim().slice(0, SEARCH_MAX)
  return api
    .get<LookupPageDto>(`/lookups/${kind}`, {
      params: { [SEARCH_PARAM[kind]]: text || undefined, pageNumber },
      signal,
    })
    .then(({ data }) => ({ items: data.items.map(toLookupItem), page: data.page }))
}

/** GET /api/lookups/managers/{managerId}/users?departmentId */
export function getManagedUsers(managerId: string, departmentId?: string, signal?: AbortSignal) {
  return api
    .get<LookupItem[]>(`/lookups/managers/${encodeURIComponent(managerId)}/users`, {
      params: { departmentId: departmentId || undefined },
      signal,
    })
    .then((response) => response.data)
}
