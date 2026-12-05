import { DEPARTMENT } from '@/permissions/access'
import type { Access } from '@/permissions/access'
import type { TaskTypeValue } from '../types'

export type CreatableTaskType = Exclude<TaskTypeValue, 'SubTask'>

/** أنواع تحتاج مهمة حملة أم، ويمكن أن تحمل عملاء (مهام فرعية) */
export const OPERATIONAL_TYPES: readonly CreatableTaskType[] = [
  'Contact',
  'FollowUp',
  'Confirmation',
  'Placement',
]

/**
 * الأنواع التي يحق للمستخدم إنشاؤها، مطابقة لـ CreateTaskCommandHandler.ValidateDepartmentPermissions:
 * العادية لأي مدير، الحملة لمدير التسويق، المشكلة لمدير خدمة العملاء،
 * التواصل/المتابعة/التثبيت/التسكين لمدير المبيعات، ومدير الإدارة يحق له الكل.
 */
export function creatableTaskTypes(access: Access): CreatableTaskType[] {
  if (!access.isManager) return []
  if (access.isAdmin) return ['Normal', 'Campaign', 'Issue', ...OPERATIONAL_TYPES]
  const types: CreatableTaskType[] = ['Normal']
  if (access.managerDepartments.includes(DEPARTMENT.marketing)) types.push('Campaign')
  if (access.managerDepartments.includes(DEPARTMENT.customerService)) types.push('Issue')
  if (access.managerDepartments.includes(DEPARTMENT.sales)) types.push(...OPERATIONAL_TYPES)
  return types
}
