import { describe, expect, it } from 'vitest'
import { loginSchema } from '@/features/auth/schemas/login.schema'

describe('loginSchema', () => {
  it('accepts an account name and a password', () => {
    const values = { accountName: 'admin', password: '12345678' }
    expect(loginSchema.parse(values)).toEqual(values)
  })

  it('trims the account name but keeps the password as typed', () => {
    expect(loginSchema.parse({ accountName: '  admin ', password: ' pass ' })).toEqual({
      accountName: 'admin',
      password: ' pass ',
    })
  })

  it.each([
    ['empty account name', { accountName: '', password: '12345678' }, 'accountName'],
    ['account name with spaces only', { accountName: '   ', password: '12345678' }, 'accountName'],
    ['empty password', { accountName: 'admin', password: '' }, 'password'],
  ])('rejects %s', (_case, values, field) => {
    const result = loginSchema.safeParse(values)
    expect(result.error?.issues.map((issue) => issue.path[0])).toEqual([field])
  })
})
