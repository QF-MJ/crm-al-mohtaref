import { useEffect } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { getContactProfile, type ProfileTarget } from './contacts.profile.api'
import type { UnifiedProfile, UnifiedProfileSection } from '../types'

// كل تبويب يطلب أقسامه فقط عند فتحه؛ النتيجة تبقى في الكاش فلا يُعاد جلبها مع كل تبديل.
const PROFILE_STALE_TIME = 5 * 60_000

export const contactProfileKey = (
  target: Partial<ProfileTarget> | undefined,
  sections: readonly UnifiedProfileSection[] = [],
) =>
  ['contacts', 'profile', target?.contactId ?? null, target?.studentId ?? null, sections] as const

export function useContactProfile(
  target: ProfileTarget | undefined,
  sections: readonly UnifiedProfileSection[],
  enabled = true,
) {
  return useQuery({
    queryKey: contactProfileKey(target, sections),
    queryFn: ({ signal }) => getContactProfile(target as ProfileTarget, sections, signal),
    enabled:
      Boolean(target && (target.contactId || target.studentId)) && sections.length > 0 && enabled,
    staleTime: PROFILE_STALE_TIME,
    refetchOnWindowFocus: false,
    retry: false,
  })
}

/** Loads the other students of the same contact so switching between them is instant */
export function usePrefetchSiblingProfiles(
  studentId: string | undefined,
  profile: UnifiedProfile | undefined,
  sections: readonly UnifiedProfileSection[],
) {
  const queryClient = useQueryClient()
  const students = profile?.contact?.students

  useEffect(() => {
    for (const { id } of students ?? []) {
      if (!id || id === studentId) continue
      void queryClient.prefetchQuery({
        queryKey: contactProfileKey({ studentId: id }, sections),
        queryFn: ({ signal }) => getContactProfile({ studentId: id }, sections, signal),
        staleTime: PROFILE_STALE_TIME,
      })
    }
  }, [students, queryClient, studentId, sections])
}
