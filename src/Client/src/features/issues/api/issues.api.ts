import { api } from '@/api/client'
import { oneOf } from '../lib/issueStatus'
import {
  ESCALATION_LEVELS,
  ISSUE_STATUSES,
  ISSUE_TYPES,
  type CreateIssueRequest,
  type EscalationLevel,
  type IssueDetails,
  type IssueDetailsDto,
  type IssueFilters,
  type IssueListItem,
  type IssueListItemDto,
  type IssueStatus,
  type IssuesPage,
  type IssuesPageDto,
  type UpdateIssueRequest,
} from '../types'

const issueUrl = (issueId: string) => `/issues/${encodeURIComponent(issueId)}`

// GET /api/issues?pageNumber&title&status&issueType&escalationLevel&contactName
//   &startTime&endTime&assignedToUserId&createdByUserId → IssuesPageDto { page, issues }.
// التاريخان يفلتران على مواعيد المهمة المرتبطة، لذلك نرسل بداية اليوم ونهايته بالوقت المحلي.
export function getIssues(filters: IssueFilters, signal?: AbortSignal) {
  return api
    .get<IssuesPageDto>('/issues', {
      params: {
        pageNumber: filters.pageNumber,
        title: filters.title,
        status: filters.status,
        issueType: filters.issueType,
        escalationLevel: filters.escalationLevel,
        contactName: filters.contactName,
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

// POST /api/issues → 201 + معرّف المشكلة. تبدأ "مفتوحة" وغير مصعّدة،
// والباك ينشئ معها مهمة من نوع "مشكلة" للمسؤول المختار مع مهمة فرعية لكل عميل.
export function createIssue(body: CreateIssueRequest) {
  return api.post<string>('/issues', body).then((response) => String(response.data))
}

// PUT /api/issues/{id} { title, description } → 204 (المنشئ أو مدير خدمة العملاء أو الإدارة)
export function updateIssue(issueId: string, body: UpdateIssueRequest) {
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

// PATCH /api/issues/{id}/escalation-level { escalationLevel } → 204
// المنشئ أو المسند إليه أو مدير خدمة العملاء أو الإدارة؛ 400 بعد الحل أو الإغلاق
export function updateIssueEscalation(issueId: string, escalationLevel: EscalationLevel) {
  return api
    .patch<void>(`${issueUrl(issueId)}/escalation-level`, { escalationLevel })
    .then(() => undefined)
}

const text = (value?: string | null) => value?.trim() ?? ''

function toListItem(dto: IssueListItemDto): IssueListItem {
  return {
    id: String(dto?.id ?? ''),
    title: text(dto?.title),
    status: oneOf(ISSUE_STATUSES, dto?.status),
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
    status: oneOf(ISSUE_STATUSES, dto?.status),
    statusLabel: text(dto?.statusName),
    type: oneOf(ISSUE_TYPES, dto?.type),
    typeLabel: text(dto?.typeName),
    escalationLevel: oneOf(ESCALATION_LEVELS, dto?.escalationLevel),
    escalationLabel: text(dto?.escalationLevelName),
    taskId: dto?.taskId ? String(dto.taskId) : '',
    taskTitle: text(dto?.taskTitle),
    createdByUserId: dto?.createdByUserId ? String(dto.createdByUserId) : '',
    createdByUserName: text(dto?.createdByUserName),
    assignedToUserId: dto?.assignedToUserId ? String(dto.assignedToUserId) : '',
    assignedToUserName: text(dto?.assignedToUserName),
  }
}
