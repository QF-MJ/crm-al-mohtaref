import {
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
  type InfiniteData,
} from '@tanstack/react-query'
import { createTask, deleteTask, getTask, getTasks, updateLeadStatus, updateTask } from './tasks.api'
import type { LeadStatusValue } from '../leadStatuses'
import { statusFromName, TASK_STATUSES } from '../taskEnums'
import type {
  TaskCreateInput,
  TaskFilters,
  TaskId,
  TaskStatusValue,
  TasksPage,
  TaskUpdateInput,
} from '../types'

export const tasksKey = ['tasks'] as const

export function useTasks(filters: TaskFilters, enabled = true) {
  return useQuery({
    queryKey: [...tasksKey, 'list', filters],
    queryFn: ({ signal }) => getTasks(filters, signal),
    enabled,
  })
}

/**
 * تمرير لا نهائي (مثل Jira): نفس GET /tasks لكن الصفحات تُجلب عند الحاجة فقط.
 * - الصفحة التالية تُطلب فقط إذا أرسل الباك hasNextPage = true.
 * - الصفحات المجلوبة تبقى في الكاش (staleTime) فلا يُعاد طلبها عند الرجوع للعرض نفسه.
 */
export function useInfiniteTasks(filters: Omit<TaskFilters, 'pageNumber'>, enabled = true) {
  return useInfiniteQuery({
    queryKey: [...tasksKey, 'infinite', filters],
    queryFn: ({ pageParam, signal }) => getTasks({ ...filters, pageNumber: pageParam }, signal),
    initialPageParam: 1,
    getNextPageParam: (lastPage, _pages, lastPageParam) =>
      lastPage.page?.hasNextPage ? lastPageParam + 1 : undefined,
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

export function useCreateTask() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (body: TaskCreateInput) => createTask(body),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: tasksKey }),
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
 * تغيير الحالة فقط (من القائمة أو اللوحة).
 * الباك لا يملك endpoint للحالة بعد، و PUT يستبدل كل الحقول،
 * لذلك نجلب التفاصيل أولاً ونعيد إرسالها كما هي مع الحالة الجديدة.
 */
export function useChangeTaskStatus() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async ({ id, status }: { id: TaskId; status: TaskStatusValue }) => {
      const task = await queryClient.fetchQuery({
        queryKey: [...tasksKey, 'detail', id],
        queryFn: ({ signal }) => getTask(id, signal),
        staleTime: 0,
      })
      if (statusFromName(task.statusName) === status) return
      await updateTask(id, {
        title: task.title,
        description: task.description,
        status,
        startTime: task.startTime,
        endTime: task.endTime,
        assignedToUserId: task.assignedToUser?.id ?? task.createdByUser.id,
      })
    },
    onSuccess: (_, { id, status }) => {
      // أداء: نعدّل الحالة داخل الصفحات المحمّلة مباشرة بدل إعادة طلب كل الصفحات
      const statusName = TASK_STATUSES.find((entry) => entry.value === status)?.backendName
      if (!statusName) return
      queryClient.setQueriesData<InfiniteData<TasksPage>>(
        { queryKey: [...tasksKey, 'infinite'] },
        (data) =>
          data && {
            ...data,
            pages: data.pages.map((page) => patchStatus(page, id, statusName)),
          },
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
              subTasks: group.subTasks.map((subTask) =>
                subTask.id === id ? { ...subTask, statusName } : subTask,
              ),
            },
          ]),
        )
      : undefined,
  }
}
