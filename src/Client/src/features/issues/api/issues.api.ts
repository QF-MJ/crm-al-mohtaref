import { api } from '@/api/client'
import { statusFromArabicName } from '../lib/issueStatus'
import type {
  IssueDetails,
  IssueDetailsDto,
  IssueFilters,
  IssueListItem,
  IssueListItemDto,
  IssueRequest,
  IssueStatus,
  IssuesPage,
  IssuesPageDto,
} from '../types'

const issueUrl = (issueId: string) => `/issues/${encodeURIComponent(issueId)}`

// GET /api/issues?pageNumber&title&status&startTime&endTime&assignedToUserId&createdByUserId
// → IssuesPageDto { page, issues }. الباك يقص الصفحة ويحسب hasNextPage بنفسه (IssueRepository.SearchAsync).
// التاريخان يفلتران على مواعيد المهمة المرتبطة، لذلك نرسل بداية اليوم ونهايته بالوقت المحلي.
export function getIssues(filters: IssueFilters, signal?: AbortSignal) {
  return api
    .get<IssuesPageDto>('/issues', {
      params: {
        pageNumber: filters.pageNumber,
        title: filters.title,
        status: filters.status,
        startTime: filters.startDate ? `${filters.startDate}T00:00:00` : undefined,
        endTime: filters.endDate ? `${filters.endDate}T23:59:59` : undefined,
        assignedToUserId: filters.assignedToUserId,
        createdByUserId: filters.createdByUserId,
      },
      signal,
    })
    .then((response): IssuesPage => {
      const data = response.data
      return {
        items: Array.isArray(data?.issues) ? data.issues.map(toListItem) : [],
        page: {
          pageNumber: data?.page?.pageNumber ?? filters.pageNumber,
          hasNextPage: Boolean(data?.page?.hasNextPage),
        },
      }
    })
}

// GET /api/issues/{id} → IssueDetailsDto (المنشئ أو المسند إليه أو مدير خدمة العملاء أو الإدارة)
export function getIssue(issueId: string, signal?: AbortSignal) {
  return api
    .get<IssueDetailsDto>(issueUrl(issueId), { signal })
    .then((response) => toDetails(response.data))
}

// POST /api/issues { title, description } → 201 + معرّف المشكلة. تبدأ بحالة Open وبلا مهمة.
export function createIssue(body: IssueRequest) {
  return api.post<string>('/issues', body).then((response) => String(response.data))
}

// PUT /api/issues/{id} { title, description } → 204 (المنشئ أو مدير خدمة العملاء أو الإدارة)
export function updateIssue(issueId: string, body: IssueRequest) {
  return api.put<void>(issueUrl(issueId), body).then(() => undefined)
}

// PATCH /api/issues/{id}/status { status: "Resolved" } → 204
// 400 عند الإغلاق قبل "تم الحل" أو بدون ملاحظة حل
export function updateIssueStatus(issueId: string, status: IssueStatus) {
  return api.patch<void>(`${issueUrl(issueId)}/status`, { status }).then(() => undefined)
}

// PATCH /api/issues/{id}/resolution-note { resolutionNote } → 204
// 400 إذا لم تكن الحالة "تم الحل". الباك يحفظ النص الفارغ كـ null.
export function updateIssueResolutionNote(issueId: string, resolutionNote: string | null) {
  return api
    .patch<void>(`${issueUrl(issueId)}/resolution-note`, { resolutionNote })
    .then(() => undefined)
}

const text = (value?: string | null) => value?.trim() ?? ''

function toListItem(dto: IssueListItemDto): IssueListItem {
  return {
    id: String(dto?.id ?? ''),
    title: text(dto?.title),
    status: statusFromArabicName(dto?.statusName),
    statusLabel: text(dto?.statusName),
    endTime: text(dto?.endTime),
    assignedToUserFullName: text(dto?.assignedToUserFullName),
  }
}

function toDetails(dto: IssueDetailsDto): IssueDetails {
  return {
    id: String(dto?.id ?? ''),
    title: text(dto?.title),
    description: text(dto?.description),
    resolutionNote: text(dto?.resolutionNote),
    status: statusFromArabicName(dto?.statusName),
    statusLabel: text(dto?.statusName),
    taskId: dto?.taskId ? String(dto.taskId) : '',
    taskTitle: text(dto?.taskTitle),
    createdByUserId: dto?.createdByUserId ? String(dto.createdByUserId) : '',
    createdByUserName: text(dto?.createdByUserName),
    assignedToUserId: dto?.assignedToUserId ? String(dto.assignedToUserId) : '',
    assignedToUserName: text(dto?.assignedToUserName),
  }
}
