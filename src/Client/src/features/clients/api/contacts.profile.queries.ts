import { useQuery } from '@tanstack/react-query'
import { getContactProfile, type ProfileTarget } from './contacts.profile.api'
import type { UnifiedProfileSection } from '../types'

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
