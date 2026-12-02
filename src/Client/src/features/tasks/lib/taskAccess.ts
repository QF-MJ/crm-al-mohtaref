import type { LookupItem } from '@/features/lookups'
import type { Access } from '@/permissions/access'
import type { TaskDetail } from '../types'

const sameId = (a: string | undefined, b: string | undefined) =>
  Boolean(a && b && a.toLowerCase() === b.toLowerCase())

/**
 * نفس قواعد UpdateTaskCommand في الباك:
 * أولاً يجب أن يكون المستخدم "مديراً" في أي قسم (AuthorizePermisions على الأمر)،
 * ثم IsOwnerAsync: منشئ المهمة، أو مدير الإدارة، أو مدير في أحد أقسام المنفذ.
 * "مدير في أحد أقسام المنفذ" = المنفذ موجود ضمن /lookups/managers/{me}/users.
 * الواجهة تُخفي الأزرار فقط؛ الباك هو من يفرض القاعدة فعلياً.
 */
export function canEditTask(
  task: TaskDetail,
  access: Access,
  currentUserId: string | undefined,
  managedUsers: LookupItem[] | undefined,
): boolean {
  // الموظف (غير المدير) يُرفض بـ 403 حتى لو كان منشئ المهمة
  if (!access.isManager) return false
  if (access.isAdmin) return true
  if (sameId(task.createdByUser.id, currentUserId)) return true
  if (!task.assignedToUser) return false
  // القائمة تستثني المدير نفسه، لكنه مدير في قسمه فيحق له تعديل مهمة مسندة إليه
  if (sameId(task.assignedToUser.id, currentUserId)) return true
  return Boolean(managedUsers?.some((user) => sameId(user.id, task.assignedToUser?.id)))
}
