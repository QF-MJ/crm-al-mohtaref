import { describe, expect, it } from 'vitest'
import { buildAccess, DEPARTMENT, ROLE } from '@/permissions/access'

const accessOf = (departmentName: string, roleName: string) =>
  buildAccess([{ id: '1', departmentName, roleName }])

describe('permission to create a campaign', () => {
  it.each([
    ['administration manager is allowed', DEPARTMENT.administration, ROLE.manager, true],
    ['marketing manager is allowed', DEPARTMENT.marketing, ROLE.manager, true],
    ['marketing employee is denied', DEPARTMENT.marketing, ROLE.employee, false],
    ['sales manager is denied', DEPARTMENT.sales, ROLE.manager, false],
    ['administration employee is denied', DEPARTMENT.administration, ROLE.employee, false],
  ])('%s', (_case, department, role, allowed) => {
    expect(accessOf(department, role).can('campaigns.create')).toBe(allowed)
  })

  it('user without permissions is denied', () => {
    expect(buildAccess([]).can('campaigns.create')).toBe(false)
  })

  it('does not mix the role of one department with another department', () => {
    const access = buildAccess([
      { id: '1', departmentName: DEPARTMENT.sales, roleName: ROLE.manager },
      { id: '2', departmentName: DEPARTMENT.marketing, roleName: ROLE.employee },
    ])
    expect(access.can('campaigns.create')).toBe(false)
  })

  it('only the administration manager can change the campaign status', () => {
    expect(accessOf(DEPARTMENT.administration, ROLE.manager).can('campaigns.changeStatus')).toBe(
      true,
    )
    expect(accessOf(DEPARTMENT.marketing, ROLE.manager).can('campaigns.changeStatus')).toBe(false)
  })
})
