import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  createIssue,
  getIssue,
  getIssues,
  updateIssue,
  updateIssueEscalation,
  updateIssueResolutionNote,
  updateIssueStatus,
} from './issues.api'
import type {
  CreateIssueRequest,
  EscalationLevel,
  IssueFilters,
  IssueStatus,
  UpdateIssueRequest,
} from '../types'

export const issueKeys = {
  all: ['issues'] as const,
  list: (filters: IssueFilters) => ['issues', 'list', filters] as const,
  detail: (issueId: string) => ['issues', 'detail', issueId] as const,
}

export function useIssues(filters: IssueFilters, enabled = true) {
  return useQuery({
    queryKey: issueKeys.list(filters),
    queryFn: ({ signal }) => getIssues(filters, signal),
    enabled,
    // نبقي الصفحة الحالية ظاهرة أثناء تحميل الصفحة التالية
    placeholderData: keepPreviousData,
  })
}

export function useIssue(issueId?: string) {
  return useQuery({
    queryKey: issueKeys.detail(issueId ?? ''),
    queryFn: ({ signal }) => getIssue(issueId!, signal),
    enabled: Boolean(issueId),
  })
}

// كل تعديل يظهر في القائمة وفي التفاصيل، فنحدّث كل استعلامات المشاكل
function useIssueMutation<TData, TVariables>(
  mutationFn: (variables: TVariables) => Promise<TData>,
) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: issueKeys.all }),
  })
}

export function useCreateIssue() {
  return useIssueMutation((body: CreateIssueRequest) => createIssue(body))
}

export function useUpdateIssue(issueId: string) {
  return useIssueMutation((body: UpdateIssueRequest) => updateIssue(issueId, body))
}

export function useUpdateIssueStatus(issueId: string) {
  return useIssueMutation((status: IssueStatus) => updateIssueStatus(issueId, status))
}

export function useUpdateIssueResolutionNote(issueId: string) {
  return useIssueMutation((note: string | null) => updateIssueResolutionNote(issueId, note))
}

export function useUpdateIssueEscalation(issueId: string) {
  return useIssueMutation((level: EscalationLevel) => updateIssueEscalation(issueId, level))
}
