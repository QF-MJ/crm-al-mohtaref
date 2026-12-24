import type { Access } from '@/permissions/access'
import type { IssueDetails } from '../types'

/**
 * صلاحيات مشكلة واحدة، بنفس منطق IsOwnerAsync في handlers الباك:
 * - التعديل (PUT): المنشئ أو مدير خدمة العملاء أو مدير الإدارة.
 * - الحالة وملاحظة الحل (PATCH): نفسهم + المسند إليه (مسؤول المهمة المرتبطة).
 * الواجهة تخفي ما لا يحق للمستخدم، والباك يبقى الحكم النهائي (403).
 */
export function issuePermissions(access: Access, userId: string | undefined, issue: IssueDetails) {
  const manageAll = access.can('issues.manageAll')
  const isCreator = Boolean(userId) && issue.createdByUserId === userId
  const isAssignee = Boolean(userId) && issue.assignedToUserId === userId
  return {
    canEdit: manageAll || isCreator,
    canWork: manageAll || isCreator || isAssignee,
  }
}
