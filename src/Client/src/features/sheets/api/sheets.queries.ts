import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { createTag, getSheet, updateQuestion } from './sheets.api'
import type { UpdateQuestionRequest } from '../types'

export const sheetKeys = {
  all: ['sheets'] as const,
  detail: (sheetId: string) => ['sheets', 'detail', sheetId] as const,
}

export function useSheet(sheetId?: string) {
  return useQuery({
    queryKey: sheetKeys.detail(sheetId ?? ''),
    queryFn: ({ signal }) => getSheet(sheetId!, signal),
    enabled: Boolean(sheetId),
  })
}

export function useUpdateQuestion(sheetId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ questionId, body }: { questionId: string; body: UpdateQuestionRequest }) =>
      updateQuestion(sheetId, questionId, body),
    // إعداد السؤال ووسوم الخيارات مشتركة بين الشيتات (الخيار يُعاد استخدامه بنصه)،
    // فنحدّث كل الشيتات المحفوظة وليس هذا الشيت فقط
    onSuccess: () => queryClient.invalidateQueries({ queryKey: sheetKeys.all }),
  })
}

export function useCreateTag() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (name: string) => createTag(name),
    // الوسم الجديد يجب أن يظهر في كل قوائم الوسوم (فلاتر العملاء وإعداد الأسئلة)
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['lookups'] }),
  })
}
