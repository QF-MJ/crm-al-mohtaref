import { beforeEach, describe, expect, it } from 'vitest'
import { AUTH_STORAGE_KEY, isTokenExpired, useAuthStore } from '@/stores/auth.store'

const loginDto = {
  token: 'access-1',
  refreshToken: 'refresh-1',
  expiresIn: '2030-01-01T12:00:00.000Z',
  userId: 'user-1',
  fullName: 'Test User',
  permissions: [{ id: 'p1', departmentName: 'الإدارة', roleName: 'مدير' }],
}

describe('auth store', () => {
  beforeEach(() => useAuthStore.getState().logout())

  it('stores the user, tokens and permissions after login', () => {
    useAuthStore.getState().login(loginDto)

    expect(useAuthStore.getState()).toMatchObject({
      token: 'access-1',
      refreshToken: 'refresh-1',
      user: {
        id: 'user-1',
        fullName: 'Test User',
        permissions: loginDto.permissions,
        tokenExpiresAt: loginDto.expiresIn,
      },
    })
  })

  it('saves the session so it survives a page reload', () => {
    useAuthStore.getState().login(loginDto)

    const saved = JSON.parse(localStorage.getItem(AUTH_STORAGE_KEY) ?? '{}')
    expect(saved.state.token).toBe('access-1')
  })

  it('clears everything on logout', () => {
    useAuthStore.getState().login(loginDto)
    useAuthStore.getState().logout()

    expect(useAuthStore.getState()).toMatchObject({ user: null, token: null, refreshToken: null })
  })

  it('keeps the old refresh token when the refresh response has none', () => {
    useAuthStore.getState().login(loginDto)
    useAuthStore.getState().applyRefresh({ ...loginDto, token: 'access-2', refreshToken: null })

    expect(useAuthStore.getState()).toMatchObject({ token: 'access-2', refreshToken: 'refresh-1' })
  })
})

describe('isTokenExpired', () => {
  const expiresAt = Date.parse(loginDto.expiresIn)
  const user = { id: '1', fullName: '', permissions: [], tokenExpiresAt: loginDto.expiresIn }

  it.each([
    ['one minute before expiry', expiresAt - 60_000, false],
    ['exactly 30 seconds before expiry', expiresAt - 30_000, true],
    ['after expiry', expiresAt + 1, true],
  ])('%s', (_case, now, expected) => {
    expect(isTokenExpired(user, now)).toBe(expected)
  })

  it('treats a missing user or date as not expired', () => {
    expect(isTokenExpired(null)).toBe(false)
    expect(isTokenExpired({ ...user, tokenExpiresAt: null })).toBe(false)
  })
})
