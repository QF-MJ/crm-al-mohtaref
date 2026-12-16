import { DEPARTMENT, type Access } from '@/permissions/access'
import type { UnifiedProfileSection } from '../types'

/** Returns only the profile sections the backend allows for the current department/role. */
export function profileSectionsFor(access: Access): UnifiedProfileSection[] {
  const sections: UnifiedProfileSection[] = ['ContactMainInfo', 'ContactStudents']
  const departments = access.departments
  const isSales = departments.includes(DEPARTMENT.sales)
  const canReadNotes =
    isSales ||
    departments.includes(DEPARTMENT.customerService) ||
    departments.includes(DEPARTMENT.academic)
  const canReadTags = isSales || departments.includes(DEPARTMENT.academic)

  if (canReadNotes) sections.push('ContactNotes')
  if (canReadTags) sections.push('ContactTags', 'StudentTags')
  if (isSales) sections.push('StudentCampaignLeads', 'StudentPayments')
  if (canReadNotes) sections.push('StudentEnrollments')

  if (access.isAdmin) {
    return [
      'ContactMainInfo',
      'ContactNotes',
      'ContactTags',
      'ContactStudents',
      'StudentTags',
      'StudentCampaignLeads',
      'StudentEnrollments',
      'StudentPayments',
    ]
  }

  return sections
}

/** PUT /contacts/{id} replaces the tag set, so editing requires reading the existing tags first. */
export function canSafelyEditContactTags(access: Access): boolean {
  return (
    access.isAdmin ||
    access.departments.includes(DEPARTMENT.sales) ||
    access.departments.includes(DEPARTMENT.academic)
  )
}
