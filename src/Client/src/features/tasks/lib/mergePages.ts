import type { TaskGroup, TaskId, TaskListItem, TasksPage } from '../types'

/** يدمج القوائم المسطحة لكل الصفحات، ويحذف التكرار (قد تنتقل مهمة بين صفحتين بعد تغيير) */
export function mergeTasks(pages: TasksPage[] | undefined): TaskListItem[] {
  const seen = new Set<TaskId>()
  const result: TaskListItem[] = []
  for (const page of pages ?? []) {
    for (const task of page.tasks ?? []) {
      if (seen.has(task.id)) continue
      seen.add(task.id)
      result.push(task)
    }
  }
  return result
}

/**
 * يدمج المجموعات: الباك يقسّم المهام الفرعية على الصفحات، فقد تظهر نفس المهمة الأم
 * في صفحتين؛ نجمع مهامها الفرعية تحت صف واحد بالترتيب وبلا تكرار.
 */
export function mergeGroups(pages: TasksPage[] | undefined): Array<[TaskId, TaskGroup]> {
  const groups = new Map<TaskId, TaskGroup>()
  for (const page of pages ?? []) {
    for (const [parentId, group] of Object.entries(page.groupTasks ?? {})) {
      const existing = groups.get(parentId)
      if (!existing) {
        groups.set(parentId, { ...group, subTasks: [...group.subTasks] })
        continue
      }
      const ids = new Set(existing.subTasks.map((subTask) => subTask.id))
      existing.subTasks.push(...group.subTasks.filter((subTask) => !ids.has(subTask.id)))
    }
  }
  return [...groups.entries()]
}
