import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  createTask,
  deleteTask,
  distributeContacts,
  getCampaignTask,
  getTask,
  getTasks,
  updateContactStatus,
  updateLeadStatus,
  updateTask,
  updateTaskStatus,
} from './tasks.api'
import type { ContactStatusValue, LeadStatusValue } from '../leadStatuses'
import { TASK_STATUSES } from '../taskEnums'
import type {
  DistributeContactsInput,
  TaskCreateInput,
  TaskDetail,
  TaskFilters,
  TaskId,
  TaskStatusValue,
  TasksPage,
  TaskUpdateInput,
} from '../types'

export const tasksKey = ['tasks'] as const

/**
 * صفحة واحدة من GET /tasks (20 عنصراً). التنقل بأزرار السابق/التالي فقط، لأن الباك
 * لا يرسل العدد الكلي. keepPreviousData: تبقى الصفحة الحالية ظاهرة حتى تصل التالية
 * بدل ظهور هيكل التحميل مع كل ضغطة.
 */
export function useTasks(filters: TaskFilters, enabled = true) {
  return useQuery({
    queryKey: [...tasksKey, 'list', filters],
    queryFn: ({ signal }) => getTasks(filters, signal),
    placeholderData: keepPreviousData,
    staleTime: 60_000,
    enabled,
  })
}

export function useTask(id: TaskId | undefined) {
  return useQuery({
    queryKey: [...tasksKey, 'detail', id],
    queryFn: ({ signal }) => {
      if (id === undefined) throw new Error('A task ID is required')
      return getTask(id, signal)
    },
    enabled: Boolean(id),
  })
}

/** مهمة الحملة (المهمة الأم) للحملة المختارة في صفحة العملاء */
export function useCampaignTask(campaignId: string | undefined, enabled = true) {
  return useQuery({
    queryKey: [...tasksKey, 'by-campaign', campaignId],
    queryFn: ({ signal }) => {
      if (!campaignId) throw new Error('A campaign ID is required')
      return getCampaignTask(campaignId, signal)
    },
    // 404 (لا مهمة للحملة) و 403 نتائج نهائية، فلا داعي لإعادة المحاولة
    retry: false,
    staleTime: 60_000,
    enabled: enabled && Boolean(campaignId),
  })
}

export function useCreateTask() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (body: TaskCreateInput) => createTask(body),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: tasksKey }),
  })
}

export function useDistributeContacts() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (body: DistributeContactsInput) => distributeContacts(body),
    // مهام جديدة، وقد تتغير حالات العملاء
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: tasksKey }),
        queryClient.invalidateQueries({ queryKey: ['contacts'] }),
      ])
    },
  })
}

export function useUpdateTask(id: TaskId) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (body: TaskUpdateInput) => updateTask(id, body),
    // التعديل قد يغيّر القائمة (الحالة/الموعد/المنفذ) والتفاصيل، وتفاصيل المهمة الأم
    onSuccess: () => queryClient.invalidateQueries({ queryKey: tasksKey }),
  })
}

export function useDeleteTask() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: TaskId) => deleteTask(id),
    onSuccess: (_, id) => {
      queryClient.removeQueries({ queryKey: [...tasksKey, 'detail', id] })
      return queryClient.invalidateQueries({ queryKey: tasksKey })
    },
  })
}

/**
 * تغيير الحالة فقط (من اللوحة أو ترويسة المجموعة أو صفحة التفاصيل) عبر
 * PATCH /tasks/{id}/status. طلب واحد بدل (جلب التفاصيل + PUT لكل الحقول) كما كان سابقاً.
 * المستدعي لا يرسل إلا إذا تغيّرت الحالة فعلاً.
 */
export function useChangeTaskStatus() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, status }: { id: TaskId; status: TaskStatusValue }) =>
      updateTaskStatus(id, status),
    onSuccess: (_, { id, status }) => {
      // أداء: نعدّل الحالة داخل الصفحات المحفوظة مباشرة بدل إعادة طلبها
      const statusName = TASK_STATUSES.find((entry) => entry.value === status)?.backendName
      if (!statusName) return
      queryClient.setQueriesData<TasksPage>(
        { queryKey: [...tasksKey, 'list'] },
        (page) => page && patchStatus(page, id, statusName),
      )
      // المهمة الأم المفتوحة تعرض حالات مهامها الفرعية: نحدّثها في الكاش فوراً
      queryClient.setQueriesData<TaskDetail>({ queryKey: [...tasksKey, 'detail'] }, (detail) =>
        detail?.subTasks?.some((subTask) => subTask.id === id)
          ? {
              ...detail,
              subTasks: detail.subTasks.map((subTask) =>
                subTask.id === id ? { ...subTask, statusName } : subTask,
              ),
            }
          : detail,
      )
    },
    onSettled: (_, __, { id }) => {
      void queryClient.invalidateQueries({ queryKey: [...tasksKey, 'detail', id] })
      // القوائم تُعلَّم قديمة فقط (بدون طلب الآن)، فتتحدث عند فتحها لاحقاً
      void queryClient.invalidateQueries({ queryKey: tasksKey, refetchType: 'none' })
    },
  })
}

/** تغيير حالة العميل المحتمل (CampaignLead) من تفاصيل المهمة. */
export function useUpdateLeadStatus() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ leadId, status }: { leadId: string; status: LeadStatusValue }) =>
      updateLeadStatus(leadId, status),
    // الحالة تظهر داخل تفاصيل المهمة (TaskStudentDto.Lead) وفي شاشة العملاء.
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: tasksKey }),
        queryClient.invalidateQueries({ queryKey: ['contacts'] }),
      ])
    },
  })
}

export function useUpdateContactStatus() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ leadId, status }: { leadId: string; status: ContactStatusValue }) =>
      updateContactStatus(leadId, status),
    // حالة التواصل تظهر في تفاصيل المهمة، وتؤثر على نتائج فلتر صفحة العملاء
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: tasksKey }),
        queryClient.invalidateQueries({ queryKey: ['contacts'] }),
      ])
    },
  })
}

function patchStatus(page: TasksPage, id: TaskId, statusName: string): TasksPage {
  return {
    ...page,
    tasks: page.tasks?.map((task) => (task.id === id ? { ...task, statusName } : task)),
    groupTasks: page.groupTasks
      ? Object.fromEntries(
          Object.entries(page.groupTasks).map(([parentId, group]) => [
            parentId,
            {
              ...group,
              // حالة المهمة الأم تتغير من ترويسة مجموعتها في العرض المجمّع
              statusName: parentId === id ? statusName : group.statusName,
              subTasks: group.subTasks.map((subTask) =>
                subTask.id === id ? { ...subTask, statusName } : subTask,
              ),
            },
          ]),
        )
      : undefined,
  }
}
