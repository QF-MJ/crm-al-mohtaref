import { DEPARTMENT, type Access } from '@/permissions/access'
import type { UnifiedProfileSection } from '../types'

// صلاحيات الأقسام مطابقة لـ GetContactQueryHandler.IsOwnerAsync في الباك:
// مدير الإدارة يرى كل الأقسام، والباقي حسب القسم (عضو = موظف أو مدير).
// الباك يرفض الطلب كله إذا احتوى قسماً غير مسموح، لذلك لا نرسل إلا المسموح.

/** الأقسام الأساسية: لكل من يحق له فتح الملف */
export const BASE_SECTIONS: readonly UnifiedProfileSection[] = [
  'ContactMainInfo',
  'ContactStudents',
]

export type ProfileTabKey =
  'overview' | 'notes' | 'tags' | 'tasks' | 'issues' | 'campaigns' | 'enrollments' | 'payments'

export interface ProfileTab {
  key: ProfileTabKey
  /** الأقسام التي يطلبها التبويب عند فتحه فقط (Lazy Loading) */
  sections: UnifiedProfileSection[]
  /** تبويب خاص بالطالب: يحتاج StudentId */
  perStudent: boolean
}

function permissions(access: Access) {
  const member = (department: string) => access.isAdmin || access.departments.includes(department)
  const manager = (department: string) =>
    access.isAdmin || access.managerDepartments.includes(department)
  return {
    sales: member(DEPARTMENT.sales),
    customerService: member(DEPARTMENT.customerService),
    academic: member(DEPARTMENT.academic),
    salesManager: manager(DEPARTMENT.sales),
    customerServiceManager: manager(DEPARTMENT.customerService),
  }
}

/** تبويبات الملف المتاحة للمستخدم بالترتيب، مع الأقسام التي يطلبها كل تبويب */
export function profileTabsFor(access: Access, hasStudent: boolean): ProfileTab[] {
  const can = permissions(access)
  const tabs: ProfileTab[] = []

  const overview: UnifiedProfileSection[] = []
  if (can.salesManager) overview.push('ContactSalesOverview')
  if (can.customerServiceManager) overview.push('ContactCustomerServiceOverview')
  if (overview.length > 0) tabs.push({ key: 'overview', sections: overview, perStudent: false })

  if (can.sales || can.customerService || can.academic) {
    tabs.push({ key: 'notes', sections: ['ContactNotes'], perStudent: false })
  }
  if (can.sales || can.academic) {
    tabs.push({
      key: 'tags',
      sections: hasStudent ? ['ContactTags', 'StudentTags'] : ['ContactTags'],
      perStudent: hasStudent,
    })
  }
  if (can.sales) tabs.push({ key: 'tasks', sections: ['ContactTasks'], perStudent: false })
  if (can.customerService) {
    tabs.push({ key: 'issues', sections: ['ContactCustomerService'], perStudent: false })
  }

  if (hasStudent) {
    if (can.sales) {
      tabs.push({ key: 'campaigns', sections: ['StudentCampaignLeads'], perStudent: true })
    }
    if (can.sales || can.customerService || can.academic) {
      tabs.push({ key: 'enrollments', sections: ['StudentEnrollments'], perStudent: true })
    }
    if (can.sales) {
      tabs.push({
        key: 'payments',
        sections: ['StudentEnrollments', 'StudentPayments'],
        perStudent: true,
      })
    }
  }
  return tabs
}

/** صفحة تعديل جهة التواصل: البيانات الرئيسية والوسوم الحالية فقط (إن سُمح بها) */
export function profileSectionsFor(access: Access): UnifiedProfileSection[] {
  const can = permissions(access)
  return can.sales || can.academic ? [...BASE_SECTIONS, 'ContactTags'] : [...BASE_SECTIONS]
}

/** PUT /contacts/{id} replaces the tag set, so editing requires reading the existing tags first. */
export function canSafelyEditContactTags(access: Access): boolean {
  return (
    access.isAdmin ||
    access.departments.includes(DEPARTMENT.sales) ||
    access.departments.includes(DEPARTMENT.academic)
  )
}
