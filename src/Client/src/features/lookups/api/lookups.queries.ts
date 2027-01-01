
import { useQuery } from '@tanstack/react-query'
import type { LookupType } from '../types'
import { getLookups, getManagedUsers } from './lookups.api'

// Campaigns
const campaignLookupTypes: LookupType[] = ['Tracks', 'Platforms']
const importLookupTypes: LookupType[] = ['Campaigns', 'Tags', 'Fields']

// Course form (campaign + track)
const courseLookupTypes: LookupType[] = ['Tracks', 'Campaigns']

// Departments
const departmentLookupTypes: LookupType[] = ['Departments']

// Sheet questions
const questionLookupTypes: LookupType[] = ['Tags', 'Fields']

const emptyLookupTypes: LookupType[] = []

// Shared lookup query
export function useLookups(
    include: LookupType[] = departmentLookupTypes,
    enabled = true,
) {
    const types = include.length > 0 ? include : emptyLookupTypes

    return useQuery({
        queryKey: ['lookups', types],
        queryFn: ({ signal }) => getLookups(types, signal),
        staleTime: 5 * 60_000,
        enabled: enabled && types.length > 0,
    })
}

// Contact filters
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
                            '[lookups] The API response does not contain Tags.',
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

// Campaign forms and filters
export function useCampaignLookups(enabled = true) {
    return useLookups(campaignLookupTypes, enabled)
}

// Course create/edit form
export function useCourseLookups(enabled = true) {
    return useLookups(courseLookupTypes, enabled)
}

// Sheet question configuration
export function useQuestionLookups(enabled = true) {
    return useLookups(questionLookupTypes, enabled)
}

// Users managed by the current manager
export function useManagedUsers(
    managerId: string | undefined,
    enabled = true,
) {
    return useQuery({
        queryKey: ['lookups', 'managed-users', managerId],
        queryFn: ({ signal }) => {
            if (!managerId) {
                throw new Error('A manager ID is required')
            }

            return getManagedUsers(managerId, signal)
        },
        staleTime: 5 * 60_000,
        enabled: enabled && Boolean(managerId),
    })
}

// The whole request fails if the API does not know one type (older APIs have no Fields),
// so retry without it to still list the campaigns.
export function useImportLookups(enabled = true) {
  return useQuery({
    queryKey: ['lookups', 'import'],
    queryFn: async ({ signal }) => {
      try {
        return await getLookups(importLookupTypes, signal)
      } catch {
        return getLookups(['Campaigns', 'Tags'], signal)
      }
    },
    staleTime: 5 * 60_000,
    retry: false,
    enabled,
  })
}
