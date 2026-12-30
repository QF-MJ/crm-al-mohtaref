import { useEffect } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { getContactProfile } from './contacts.profile.api'
import type { UnifiedProfile, UnifiedProfileSection } from '../types'

// الملف للقراءة فقط ولا يتغير أثناء التنقل بين الطلاب؛
// نعتبره طازجاً مدة كافية حتى لا يعاد جلبه مع كل تبديل أو رجوع.
const PROFILE_STALE_TIME = 5 * 60_000

export const contactProfileKey = (id?: string, sections: readonly UnifiedProfileSection[] = []) =>
  ['contacts', 'profile', id, sections] as const

export function useContactProfile(
  id: string | undefined,
  sections: readonly UnifiedProfileSection[],
) {
  return useQuery({
    queryKey: contactProfileKey(id, sections),
    queryFn: ({ signal }) => getContactProfile(id as string, sections, signal),
    enabled: Boolean(id),
    staleTime: PROFILE_STALE_TIME,
    // البيانات للقراءة فقط؛ إعادة الجلب عند التركيز لا تضيف قيمة وتسبب وميضاً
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
        queryKey: contactProfileKey(id, sections),
        queryFn: ({ signal }) => getContactProfile(id, sections, signal),
        staleTime: PROFILE_STALE_TIME,
      })
    }
  }, [students, queryClient, studentId, sections])
}
