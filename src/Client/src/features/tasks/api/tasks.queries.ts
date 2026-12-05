import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { deleteTask, getTask, getTasks, updateLeadStatus, updateTask } from './tasks.api'
import type { LeadStatusValue } from '../leadStatuses'
import { statusFromName } from '../taskEnums'
import type { TaskFilters, TaskId, TaskStatusValue, TaskUpdateInput } from '../types'

export const tasksKey = ['tasks'] as const

export function useTasks(filters: TaskFilters, enabled = true) {
  return useQuery({
    queryKey: [...tasksKey, 'list', filters],
    queryFn: ({ signal }) => getTasks(filters, signal),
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
    onSettled: () => queryClient.invalidateQueries({ queryKey: tasksKey }),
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
