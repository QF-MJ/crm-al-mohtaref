import { describe, expect, it } from 'vitest'
import { campaignFormSchema } from '@/features/campaigns/schemas/campaign.schema'

const valid = {
  title: 'Summer campaign',
  description: '',
  trackId: 'track-1',
  budget: '1500.50',
  platformIds: ['platform-1'],
}

const errorsOf = (changes: Partial<typeof valid>) =>
  campaignFormSchema
    .safeParse({ ...valid, ...changes })
    .error?.issues.map((issue) => [issue.path[0], issue.message]) ?? []

describe('campaignFormSchema', () => {
  it('accepts valid data and an empty description', () => {
    expect(campaignFormSchema.parse(valid)).toEqual(valid)
  })

  it('trims the title', () => {
    expect(campaignFormSchema.parse({ ...valid, title: '  Summer ' }).title).toBe('Summer')
  })

  it.each([
    ['empty title', { title: '  ' }, ['title', 'validation.required']],
    ['title over 200 characters', { title: 'a'.repeat(201) }, ['title', 'validation.maxLength']],
    [
      'description over 2000 characters',
      { description: 'a'.repeat(2001) },
      ['description', 'validation.maxLength'],
    ],
    ['no track', { trackId: '' }, ['trackId', 'validation.required']],
    ['empty budget', { budget: '' }, ['budget', 'validation.required']],
    ['text budget', { budget: 'abc' }, ['budget', 'campaigns.validation.budgetNumber']],
    ['negative budget', { budget: '-1' }, ['budget', 'campaigns.validation.budgetMin']],
    [
      'budget with three decimals',
      { budget: '10.555' },
      ['budget', 'campaigns.validation.budgetPrecision'],
    ],
    ['no platform', { platformIds: [] }, ['platformIds', 'campaigns.validation.platformRequired']],
  ])('rejects %s', (_case, changes, expected) => {
    expect(errorsOf(changes)).toContainEqual(expected)
  })

  it.each(['0', '10', '10.5', '10.55', '9999999999999999.99'])('accepts budget %s', (budget) => {
    expect(errorsOf({ budget })).toEqual([])
  })

  it('accepts the maximum lengths', () => {
    expect(errorsOf({ title: 'a'.repeat(200), description: 'a'.repeat(2000) })).toEqual([])
  })
})
