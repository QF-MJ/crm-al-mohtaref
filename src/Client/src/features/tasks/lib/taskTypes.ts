import { DEPARTMENT } from '@/permissions/access'
import type { Access } from '@/permissions/access'
import type { TaskTypeValue } from '../types'

export type CreatableTaskType = Exclude<TaskTypeValue, 'SubTask'>

/** Issue and Placement tasks are created by the backend only; it rejects them on POST /tasks */
export type ManualTaskType = Exclude<CreatableTaskType, 'Issue' | 'Placement'>

/**
 * أنواع العملاء: تحتاج مهمة حملة أم وعملاء محددين (مهام فرعية)،
 * لذلك لا تُنشأ إلا من صفحة العملاء بعد تحديد حملة وجهات اتصال.
 */
export const OPERATIONAL_TYPES: readonly CreatableTaskType[] = ['Contact', 'Payment', 'Placement']

const ALL_TYPES: readonly CreatableTaskType[] = [
  'Normal',
  'Campaign',
  'Issue',
  ...OPERATIONAL_TYPES,
]

/** أنواع الأقسام إضافة إلى "مهمة عادية" (مطابق لـ Department.IsTaskTypeAllowed في الباك) */
function typesOfDepartments(departments: readonly string[]): CreatableTaskType[] {
  const types: CreatableTaskType[] = ['Normal']
  if (departments.includes(DEPARTMENT.marketing)) types.push('Campaign')
  if (departments.includes(DEPARTMENT.customerService)) types.push('Issue')
  if (departments.includes(DEPARTMENT.sales)) types.push(...OPERATIONAL_TYPES)
  return types
}

/** Mirrors CreateTaskCommand permissions and CurrentUserExtensions.EnsureCanManageTaskType */
export function creatableTaskTypes(access: Access): ManualTaskType[] {
  if (!access.can('tasks.create')) return []
  const manages = (department: string) =>
    access.isAdmin || access.managerDepartments.includes(department)
  const types: ManualTaskType[] = ['Normal']
  if (manages(DEPARTMENT.marketing)) types.push('Campaign')
  if (manages(DEPARTMENT.sales)) types.push('Contact', 'Payment')
  return types
}

/**
 * الأنواع المتاحة في فلتر صفحة المهام (GetTasksQueryHandler.ValidateDepartmentPermissions):
 * بالعضوية في القسم (مدير أو موظف)، ومدير الإدارة يرى الكل.
 */
export function viewableTaskTypes(access: Access): CreatableTaskType[] {
  if (access.isAdmin) return [...ALL_TYPES]
  return typesOfDepartments(access.departments)
}
