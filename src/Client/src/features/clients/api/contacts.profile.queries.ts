import { useEffect } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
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

/**
 * تحميل ملفات الطلاب المرتبطين بالخلفية بعد فتح الملف الموحد،
 * حتى يكون التبديل بينهم فورياً بلا طلب شبكة ولا وميض تحميل.
 */
export function usePrefetchSiblingProfiles(studentIds: readonly string[]) {
  const queryClient = useQueryClient()
  // التبعية نصية حتى لا يعاد التنفيذ مع كل مصفوفة جديدة بنفس القيم
  const idsKey = studentIds.join('|')

  useEffect(() => {
    for (const id of idsKey ? idsKey.split('|') : []) {
      void queryClient.prefetchQuery({
        queryKey: contactProfileKey(id),
        queryFn: ({ signal }) => getContactProfile(id, signal),
        staleTime: PROFILE_STALE_TIME,
      })
    }
  }, [idsKey, queryClient])
}
