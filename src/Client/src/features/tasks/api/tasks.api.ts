import { api } from '@/api/client'
import type { LeadStatusValue } from '../leadStatuses'
import {
  contactStatusFromValue,
  recallContactStatus,
  rememberContactStatus,
  type ContactStatusValue,
} from '../contactStatuses'
import type {
  TaskContact,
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
    .then((response) => withKnownContactStatuses(response.data))

// دمج حالة التواصل: نحفظ ما يأتي من السيرفر متى وُجد، وإلا نعرض آخر قيمة محفوظة لهذا الـ lead
function withKnownContactStatuses(task: TaskDetail): TaskDetail {
  const apply = (contact: TaskContact) => ({
    ...contact,
    students: contact.students?.map((student) => {
      if (!student.lead?.id) return student
      const fromServer = contactStatusFromValue(student.lead.contactStatus)
      if (fromServer) rememberContactStatus(student.lead.id, fromServer)
      const known = fromServer ?? recallContactStatus(student.lead.id)
      return known ? { ...student, lead: { ...student.lead, contactStatus: known } } : student
    }),
  })
  return {
    ...task,
    contacts: task.contacts?.map(apply),
    subTasks: task.subTasks?.map((sub) => ({ ...sub, contacts: sub.contacts.map(apply) })),
  }
}

// GET /api/tasks/by-campaign/{campaignId} → { id, title } مهمة الحملة (المهمة الأم لمهام العملاء).
// مدير الإدارة أو مدير المبيعات فقط، و 404 إذا لم تُنشأ مهمة لهذه الحملة بعد.
export const getCampaignTask = (campaignId: string, signal?: AbortSignal) =>
  api
    .get<TaskSummary>(`/tasks/by-campaign/${encodeURIComponent(campaignId)}`, { signal })
    .then((response) => response.data)

// POST /api/tasks → 201 + معرّف المهمة. مدير قسم فقط، والنوع حسب القسم (CreateTaskCommandHandler)
export const createTask = (body: TaskCreateInput) =>
  api.post<string>('/tasks', body).then((response) => String(response.data))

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

// PATCH /api/campaigns/leads/{id}/contact-status → 204. يحدّث CampaignLead.ContactStatus.
// الصلاحية في الباك: مدير الإدارة، مدير المبيعات، أو موظف المبيعات (دون اشتراط ملكية المهمة).
export const updateContactStatus = (leadId: string, status: ContactStatusValue) =>
  api
    .patch<void>(`/campaigns/leads/${encodeURIComponent(leadId)}/contact-status`, { status })
    .then(() => undefined)
