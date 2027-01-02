import { useQuery } from '@tanstack/react-query'
import type { DashboardSection } from '../types'
import { getDashboard } from './dashboard.api'

export function useDashboard(userId: string | undefined, sections: DashboardSection[]) {
  return useQuery({
    queryKey: ['dashboard', userId, sections],
    queryFn: ({ signal }) => getDashboard(userId ?? '', sections, signal),
    enabled: Boolean(userId) && sections.length > 0,
    // The numbers come from every module, so refresh each time the page opens
    staleTime: 0,
  })
}
