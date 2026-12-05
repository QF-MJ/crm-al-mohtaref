import { useQuery } from '@tanstack/react-query'
import type { LookupType } from '../types'
import { getActiveTasks, getLookups, getManagedUsers } from './lookups.api'

const departmentLookupTypes: LookupType[] = ['Departments']
const emptyLookupTypes: LookupType[] = []

// include ثابتة لكل مجموعة حتى لا تتغير queryKey مع كل render
export function useLookups(include: LookupType[] = departmentLookupTypes, enabled = true) {
  const types = include.length > 0 ? include : emptyLookupTypes
  return useQuery({
    queryKey: ['lookups', types],
    queryFn: ({ signal }) => getLookups(types, signal),
    staleTime: 5 * 60_000,
    enabled: enabled && types.length > 0,
  })
}

// فلاتر العملاء: نحاول جلب المسارات والحملات والوسوم، مع تراجع تدريجي
// لأن بعض نسخ الباك لا تدعم Campaigns أو Tags في /lookups بعد.
export function useContactLookups(enabled = true) {
  return useQuery({
    queryKey: ['lookups', 'contacts'],
    queryFn: async ({ signal }) => {
      const attempts: LookupType[][] = [
        ['Tracks', 'Campaigns', 'Tags'],
        ['Tracks', 'Tags'],
        ['Tracks', 'Campaigns'],
        ['Tracks'],
      ]

      let lastError: unknown
      for (const types of attempts) {
        try {
          const result = await getLookups(types, signal)
          if (import.meta.env.DEV && types.includes('Tags') && !result.tags?.length) {
            console.warn(
              '[lookups] الرد لا يحتوي وسوم. تأكد أن الباك يضيف Tags إلى LookupType و LookupsDto و GetLookupsQueryHandler.',
              result,
            )
          }
          return result
        } catch (error) {
          lastError = error
        }
      }

      throw lastError
    },
    staleTime: 5 * 60_000,
    retry: false,
    enabled,
  })
}

// المستخدمون الذين يحق للمدير الحالي متابعة مهامهم أو إسنادها إليهم
export function useManagedUsers(managerId: string | undefined, enabled = true) {
  return useQuery({
    queryKey: ['lookups', 'managed-users', managerId],
    queryFn: ({ signal }) => {
      if (!managerId) throw new Error('A manager ID is required')
      return getManagedUsers(managerId, signal)
    },
    staleTime: 5 * 60_000,
    enabled: enabled && Boolean(managerId),
  })
}

// المهام النشطة من نوع معيّن (مثلاً مهام الحملات لتكون مهمة أم)
export function useActiveTasks(type: string, enabled = true) {
  return useQuery({
    queryKey: ['lookups', 'active-tasks', type],
    queryFn: ({ signal }) => getActiveTasks(type, signal),
    staleTime: 60_000,
    retry: false,
    enabled,
  })
}
