import { api } from '@/api/client'
import type { DashboardDto, DashboardSection } from '../types'

// GET /api/dashboard?sections=A&sections=B&userId&utcOffsetMinutes
// userId has to be the signed-in user
export function getDashboard(userId: string, sections: DashboardSection[], signal?: AbortSignal) {
  return api
    .get<DashboardDto>('/dashboard', {
      params: { sections, userId, utcOffsetMinutes: -new Date().getTimezoneOffset() },
      paramsSerializer: { indexes: null },
      signal,
    })
    .then((response) => response.data)
}
