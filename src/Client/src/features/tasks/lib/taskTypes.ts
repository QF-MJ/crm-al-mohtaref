import { DEPARTMENT } from '@/permissions/access'
import type { Access } from '@/permissions/access'
import type { TaskTypeValue } from '../types'

export type CreatableTaskType = Exclude<TaskTypeValue, 'SubTask'>

/** ما تعرضه صفحة إضافة المهام: كل الأنواع عدا "مشكلة" (تُنشأ مع المشكلة نفسها) */
export type ManualTaskType = Exclude<CreatableTaskType, 'Issue'>

/**
 * أنواع العملاء: تحتاج مهمة حملة أم وعملاء محددين (مهام فرعية)،
 * لذلك لا تُنشأ إلا من صفحة العملاء بعد تحديد حملة وجهات اتصال.
 */
export const OPERATIONAL_TYPES: readonly CreatableTaskType[] = [
  'Contact',
  'FollowUp',
  'Confirmation',
  'Placement',
]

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

/** مهمة "مشكلة" تُنشأ تلقائياً مع المشكلة فقط (POST /api/issues)، والباك يرفض إنشاءها من المهام */
const isManualType = (type: CreatableTaskType): type is ManualTaskType => type !== 'Issue'

/**
 * الأنواع التي يحق للمستخدم إنشاؤها من صفحة المهام (CreateTaskCommandHandler.ValidateDepartmentPermissions):
 * مدير الإدارة: الكل. مدير المبيعات: العادية + أنواع العملاء. مدير التسويق: العادية + الحملة.
 * مدير خدمة العملاء ومدير التوجيه: العادية فقط. الموظف: لا شيء.
 * "مشكلة" مستثناة دائماً: تُنشأ من صفحة تسجيل المشكلة.
 */
export function creatableTaskTypes(access: Access): ManualTaskType[] {
  if (!access.isManager) return []
  const types = access.isAdmin ? [...ALL_TYPES] : typesOfDepartments(access.managerDepartments)
  return types.filter(isManualType)
}

/**
 * الأنواع المتاحة في فلتر صفحة المهام (GetTasksQueryHandler.ValidateDepartmentPermissions):
 * نفس القاعدة لكن بالعضوية في القسم (مدير أو موظف)، ومدير الإدارة يرى الكل.
 */
export function viewableTaskTypes(access: Access): CreatableTaskType[] {
  if (access.isAdmin) return [...ALL_TYPES]
  return typesOfDepartments(access.departments)
}
