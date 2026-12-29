import type { LookupItem } from '@/features/lookups'
import { DEPARTMENT, type Access } from '@/permissions/access'
import { typeFromName } from '../taskEnums'
import type { TaskDetail, TaskTypeValue } from '../types'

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

/**
 * نفس قواعد UpdateTaskStatusCommandHandler (PATCH /api/tasks/{id}/status):
 * لا يوجد شرط "مدير" على الأمر، ثم IsOwnerAsync: المنفذ نفسه (ولو كان موظفاً)،
 * أو مدير الإدارة، أو مدير في أحد أقسام المنفذ (/lookups/managers/{me}/users).
 * منشئ المهمة وحده لا يكفي هنا، بخلاف canEditTask.
 */
export function canChangeTaskStatus(
  task: TaskDetail,
  access: Access,
  currentUserId: string | undefined,
  managedUsers: LookupItem[] | undefined,
): boolean {
  if (!task.assignedToUser) return access.isAdmin
  if (sameId(task.assignedToUser.id, currentUserId) || access.isAdmin) return true
  return Boolean(managedUsers?.some((user) => sameId(user.id, task.assignedToUser?.id)))
}

/**
 * هل يظهر اسم الموظف كرابط لصفحته؟ نفس قواعد GET /api/users/{id} و users.view:
 * مدير الإدارة يرى الجميع، ومدير القسم يرى نفسه وموظفي أقسامه، والموظف لا يرى صفحات الموظفين.
 */
export function canOpenUser(
  targetUserId: string | undefined,
  access: Access,
  currentUserId: string | undefined,
  managedUsers: LookupItem[] | undefined,
): boolean {
  if (!targetUserId || !access.can('users.view')) return false
  if (access.isAdmin || sameId(targetUserId, currentUserId)) return true
  return Boolean(managedUsers?.some((user) => sameId(String(user.id), targetUserId)))
}

/**
 * أنواع المهام التي يعتمد عليها الباك في IsLeadAssignedToUserAsync
 * لمنح موظف المبيعات حق تعديل حالة الـ lead.
 */
const LEAD_OWNER_TASK_TYPES: ReadonlySet<TaskTypeValue> = new Set([
  'Contact',
  'FollowUp',
  'Confirmation',
  'Placement',
])

/**
 * زر تغيير حالة العميل المحتمل:
 * مدير الإدارة ومدير/موظف المبيعات (وفق UpdateLeadStatusCommand)،
 * والموظف لا يرى الزر إلا على مهمة مسندة إليه من الأنواع التي يتحقق بها الباك.
 * تبقى القاعدة النهائية في الباك؛ الواجهة تخفي فقط ما سيُرفض.
 */
export function canChangeLeadStatus(
  task: TaskDetail,
  access: Access,
  currentUserId: string | undefined,
): boolean {
  if (!access.can('leads.updateStatus')) return false
  if (access.isAdmin || access.managerDepartments.includes(DEPARTMENT.sales)) return true
  if (!sameId(task.assignedToUser?.id, currentUserId)) return false

  const isLeadOwnerType = (typeName: string | undefined) => {
    const type = typeFromName(typeName)
    return type ? LEAD_OWNER_TASK_TYPES.has(type) : false
  }

  // المهمة نفسها من الأنواع المعتمدة، أو مهمة فرعية تابعة لواحدة منها
  return isLeadOwnerType(task.typeName) || isLeadOwnerType(task.parentTask?.typeName)
}

/**
 * تعديل حالة التواصل (PATCH /campaigns/leads/{id}/contact-status):
 * [AuthorizePermissions] في UpdateContactStatusCommand تسمح لمدير الإدارة ومدير/موظف المبيعات،
 * و UpdateContactStatusCommandHandler لا يطبّق فحص IsLeadAssignedToUserAsync،
 * لذلك يكفي هنا access.can('leads.updateStatus') بغض النظر عن نوع المهمة أو منفذها.
 */
export function canChangeContactStatus(access: Access): boolean {
  return access.can('leads.updateStatus')
}
