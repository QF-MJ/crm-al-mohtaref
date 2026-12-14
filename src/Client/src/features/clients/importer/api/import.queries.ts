import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { campaignKeys } from '@/features/campaigns'
import {
  getSheet,
  importContacts,
  linkSpreadsheet,
  syncSheets,
  updateSheetQuestion,
} from './import.api'
import type { UpdateSheetQuestionRequest } from '../types'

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

// الرابط والتبويبات جزء من تفاصيل الحملة، فنحدّثها بعد كل تغيير
export function useLinkSpreadsheet(campaignId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (url: string) => linkSpreadsheet(campaignId, url),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: campaignKeys.detail(campaignId) }),
  })
}

export function useSyncSheets(campaignId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: () => syncSheets(campaignId),
    onSuccess: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: campaignKeys.detail(campaignId) }),
        queryClient.invalidateQueries({ queryKey: sheetKeys.all }),
      ]),
  })
}

// إعداد السؤال مشترك بين كل التبويبات التي تحتوي نفس السؤال، فنحدّث كل الشيتات
export function useUpdateSheetQuestion(sheetId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ questionId, body }: { questionId: string; body: UpdateSheetQuestionRequest }) =>
      updateSheetQuestion(sheetId, questionId, body),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: sheetKeys.all }),
  })
}

export function useImportContacts() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (campaignId?: string) => importContacts(campaignId),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['contacts'] }),
  })
}
