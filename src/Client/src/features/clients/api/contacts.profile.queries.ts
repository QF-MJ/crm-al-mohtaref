import { useQuery } from '@tanstack/react-query'
import { getContactProfile } from './contacts.profile.api'

// الملف للقراءة فقط ولا يتغير أثناء التنقل بين الطلاب؛
// نعتبره طازجاً مدة كافية حتى لا يعاد جلبه مع كل تبديل أو رجوع.
const PROFILE_STALE_TIME = 5 * 60_000

export const contactProfileKey = (id?: string) => ['contacts', 'profile', id] as const

export function useContactProfile(id?: string) {
  return useQuery({
    queryKey: contactProfileKey(id),
    queryFn: ({ signal }) => getContactProfile(id as string, signal),
    enabled: Boolean(id),
    staleTime: PROFILE_STALE_TIME,
    // البيانات للقراءة فقط؛ إعادة الجلب عند التركيز لا تضيف قيمة وتسبب وميضاً
    refetchOnWindowFocus: false,
    retry: false,
  })
}
