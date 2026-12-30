import { DEPARTMENT } from '@/permissions/access'
import type { Access } from '@/permissions/access'
import {
  CONTACT_TASK_STATUSES,
  PAYMENT_TASK_STATUSES,
  type ContactStatusValue,
  type PaymentStatusValue,
} from '@/lib/customerStatuses'
import type { TaskTypeValue } from '../types'

// المرجع: TaskType في الباك (Normal, Issue, Campaign, Contact, Payment, Placement, SubTask).
// ليست كل الأنواع قابلة للإنشاء من الواجهة:
// - "مهمة فرعية" تُنشأ ضمن مهمة أم فقط.
// - "مشكلة" تُنشأ تلقائياً مع تسجيل المشكلة، و"تسكين" تُنشأ تلقائياً مع التسجيل (IsInternal في الباك).

export type CreatableTaskType = Exclude<TaskTypeValue, 'SubTask'>

/** الأنواع التي يمكن إنشاؤها يدوياً من صفحة إضافة المهمة */
export type ManualTaskType = 'Normal' | 'Campaign' | CustomerTaskType

/** أنواع العملاء: تحتاج مهمة الحملة كمهمة أم، وعملاء محددين (مهام فرعية) */
export type CustomerTaskType = 'Contact' | 'Payment'

export const CUSTOMER_TASK_TYPES: readonly CustomerTaskType[] = ['Contact', 'Payment']

/** أنواع العمليات كما في TaskTypeExtensions.IsOperationalTask: وحدها مقبولة في التوزيع التلقائي */
export const OPERATIONAL_TYPES: readonly CreatableTaskType[] = ['Contact', 'Payment', 'Placement']

export const isCustomerTaskType = (type: string): type is CustomerTaskType =>
  (CUSTOMER_TASK_TYPES as readonly string[]).includes(type)

const isSalesManager = (access: Access) => access.managerDepartments.includes(DEPARTMENT.sales)

/**
 * الأنواع المتاحة عند فتح صفحة الإضافة مباشرة (EnsureCanManageTaskType):
 * "مهمة عادية" لكل من يحق له الإنشاء، و"حملة" لمدير الإدارة ومدير التسويق.
 */
export function creatableTaskTypes(access: Access): ManualTaskType[] {
  // من يحق له الإنشاء أصلاً: capability "tasks.create" (سمات CreateTaskCommand في الباك)
  if (!access.can('tasks.create')) return []
  const types: ManualTaskType[] = ['Normal']
  if (access.isAdmin || access.managerDepartments.includes(DEPARTMENT.marketing)) {
    types.push('Campaign')
  }
  return types
}

/** إنشاء مهام التواصل والدفع للعملاء المحددين: مدير الإدارة أو مدير المبيعات */
export function canCreateCustomerTasks(access: Access): boolean {
  return access.isAdmin || isSalesManager(access)
}

/** الحالات المختارة في فلاتر صفحة العملاء، وهي التي تحدد نوع المهمة المسموح */
export interface CustomerStatusFilter {
  contactStatus?: ContactStatusValue
  paymentStatus?: PaymentStatusValue
}

/**
 * أنواع مهام العملاء المسموحة حسب فلتر الحالة (EnsureAllowedForCustomerStatus):
 * تواصل ← حالة التواصل "لا يوجد" أو "اتصال لاحقاً". دفع ← حالة الدفع "لم يدفع" أو "دفع جزئي".
 * صفحة العملاء لا تعرض حالة كل عميل، لذلك نعتمد على الفلتر المطبق: كل الظاهرين يحملون هذه الحالة.
 */
export function customerTaskTypesFor(filter: CustomerStatusFilter): CustomerTaskType[] {
  const types: CustomerTaskType[] = []
  if (filter.contactStatus && CONTACT_TASK_STATUSES.includes(filter.contactStatus)) {
    types.push('Contact')
  }
  if (filter.paymentStatus && PAYMENT_TASK_STATUSES.includes(filter.paymentStatus)) {
    types.push('Payment')
  }
  return types
}

/**
 * الأنواع المتاحة في فلتر صفحة المهام (GetTasksQueryHandler.ValidateDepartmentPermissions):
 * "مهمة عادية" للجميع، والباقي بالعضوية في القسم (مدير أو موظف)، ومدير الإدارة يرى الكل.
 */
export function viewableTaskTypes(access: Access): CreatableTaskType[] {
  if (access.isAdmin) return ['Normal', 'Campaign', 'Issue', ...OPERATIONAL_TYPES]
  const types: CreatableTaskType[] = ['Normal']
  if (access.departments.includes(DEPARTMENT.marketing)) types.push('Campaign')
  if (access.departments.includes(DEPARTMENT.customerService)) types.push('Issue')
  if (access.departments.includes(DEPARTMENT.sales)) types.push(...OPERATIONAL_TYPES)
  return types
}
