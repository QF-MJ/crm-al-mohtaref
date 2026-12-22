import { describe, expect, it } from 'vitest'
import { describeApiError, isHumanMessage, toApiError } from '@/api/errors'

// Returns the key itself, so the test checks which message was chosen
const t = (key: string) => key

describe('isHumanMessage', () => {
  it.each([
    ['accepts a readable message', 'كلمة السر أو اسم الحساب غير صحيحين', true],
    ['rejects a technical message', 'Request failed with status code 500', false],
    ['rejects an HTML page', '<html>Bad Gateway</html>', false],
    ['rejects an empty text', '   ', false],
    ['rejects a very long text', 'a'.repeat(201), false],
    ['rejects a non text value', 42, false],
  ])('%s', (_case, value, expected) => {
    expect(isHumanMessage(value)).toBe(expected)
  })
})

describe('toApiError', () => {
  it('keeps an error that is already normalized', () => {
    const error = { status: 409, message: 'Conflict' }
    expect(toApiError(error)).toBe(error)
  })

  it('gives unknown errors status 0', () => {
    expect(toApiError(new Error('boom'))).toEqual({ status: 0, message: 'boom' })
    expect(toApiError(undefined)).toEqual({ status: 0, message: 'Unknown error' })
  })
})

describe('describeApiError', () => {
  it('shows the server message when it is readable', () => {
    expect(describeApiError({ status: 409, message: 'العنوان مستخدم' }, t)).toBe('العنوان مستخدم')
  })

  it.each([
    [0, 'errors.connection'],
    [400, 'errors.invalidRequest'],
    [401, 'errors.invalidCredentials'],
    [403, 'errors.forbiddenAction'],
    [404, 'errors.notFoundItem'],
    [409, 'errors.conflict'],
    [429, 'errors.tooManyAttempts'],
    [500, 'errors.server'],
    [503, 'errors.unavailable'],
  ])('status %i without a readable message gives %s', (status, key) => {
    expect(describeApiError({ status, message: '' }, t)).toBe(key)
  })

  it('never shows details of an internal server error', () => {
    expect(describeApiError({ status: 500, message: 'SQL timeout' }, t)).toBe('errors.server')
  })
})
