import { api } from '@/api/client'
import type { ContactStatusValue, LeadStatusValue } from '../leadStatuses'
import type {
  DistributeContactsInput,
  DistributeContactsResult,
  TaskCreateInput,
  TaskDetail,
  TaskFilters,
  TaskId,
  TasksPage,
  TaskStatusValue,
  TaskSummary,
  TaskUpdateInput,
} from '../types'

// معاملات الاستعلام بـ PascalCase كما في GetTasksRequest (ASP.NET لا يفرّق بين الحالتين أصلاً)
export const getTasks = (filters: TaskFilters, signal?: AbortSignal) =>
  api
    .get<TasksPage>('/tasks', {
      params: {
        PageNumber: filters.pageNumber,
        Title: filters.title,
        Type: filters.type,
        StartTime: filters.startTime,
        EndTime: filters.endTime,
        AssignedToUserId: filters.assignedToUserId,
        CreatedByUserId: filters.createdByUserId,
        DepartmentId: filters.departmentId,
        GroupBySubTask: filters.groupBySubTask,
      },
      signal,
    })
    .then((response) => response.data)

export const getTask = (id: TaskId, signal?: AbortSignal) =>
  api
    .get<TaskDetail>(`/tasks/${encodeURIComponent(id)}`, { signal })
    .then((response) => response.data)

// GET /api/tasks/by-campaign/{campaignId} → { id, title } مهمة الحملة (المهمة الأم لمهام العملاء).
// مدير الإدارة أو مدير المبيعات فقط، و 404 إذا لم تُنشأ مهمة لهذه الحملة بعد.
export const getCampaignTask = (campaignId: string, signal?: AbortSignal) =>
  api
    .get<TaskSummary>(`/tasks/by-campaign/${encodeURIComponent(campaignId)}`, { signal })
    .then((response) => response.data)

// POST /api/tasks → 201 + معرّف المهمة. مدير قسم فقط، والنوع حسب القسم (CreateTaskCommandHandler)
export const createTask = (body: TaskCreateInput) =>
  api.post<string>('/tasks', body).then((response) => String(response.data))

// POST /api/tasks/distribute → DistributeContactsResult. مدير الإدارة أو مدير المبيعات.
// الباك يختار العملاء المطابقين للفلاتر بنفسه ويوزعهم على الموظفين والفترات.
export const distributeContacts = (body: DistributeContactsInput) =>
  api.post<DistributeContactsResult>('/tasks/distribute', body).then((response) => response.data)

// الباك يستبدل كل الحقول (PUT) ويرجّع 204
export const updateTask = (id: TaskId, body: TaskUpdateInput) =>
  api.put<void>(`/tasks/${encodeURIComponent(id)}`, body).then(() => undefined)

// PATCH /api/tasks/{id}/status { taskStatus } → 204. تغيير الحالة فقط بدون باقي الحقول.
// الصلاحية في الباك: مدير أي قسم (UpdateTaskStatusCommand). القيمة تُرسل بالاسم (JsonStringEnumConverter).
export const updateTaskStatus = (id: TaskId, status: TaskStatusValue) =>
  api
    .patch<void>(`/tasks/${encodeURIComponent(id)}/status`, { taskStatus: status })
    .then(() => undefined)

// DELETE /api/tasks/{id} → 204. مدير الإدارة فقط (DeleteTaskCommand)،
// و 409 إذا كانت المهمة فرعية أو لها مهام فرعية
export const deleteTask = (id: TaskId) =>
  api.delete<void>(`/tasks/${encodeURIComponent(id)}`).then(() => undefined)

// PATCH /api/campaigns/leads/{id}/status → 204. يحدّث CampaignLead.Status مباشرة.
// الصلاحية: مدير الإدارة، مدير المبيعات، أو موظف مبيعات مكلّف بمهمة على هذا الـ lead.
export const updateLeadStatus = (leadId: string, status: LeadStatusValue) =>
  api
    .patch<void>(`/campaigns/leads/${encodeURIComponent(leadId)}/status`, { status })
    .then(() => undefined)

// PATCH /api/campaigns/leads/{id}/contact-status { status } → 204. يحدّث CampaignLead.ContactStatus.
// الصلاحية: مدير الإدارة، مدير/موظف المبيعات (UpdateContactStatusCommand، بلا تحقق من الإسناد).
export const updateContactStatus = (leadId: string, status: ContactStatusValue) =>
  api
    .patch<void>(`/campaigns/leads/${encodeURIComponent(leadId)}/contact-status`, { status })
    .then(() => undefined)
