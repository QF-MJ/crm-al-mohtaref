import { describe, expect, it } from 'vitest'
import { isCampaignEditable, statusFromArabicName } from '@/features/campaigns/lib/campaignStatus'

describe('statusFromArabicName', () => {
  it.each([
    ['جديدة', 'New'],
    ['معتمدة', 'Approved'],
    ['قيد التنفيذ', 'InProgress'],
    ['مكتملة', 'Completed'],
    ['تحتاج إلى تعديل', 'NeedsModification'],
    ['ملغاة', 'Cancelled'],
    ['مرفوضة', 'Rejected'],
  ])('%s becomes %s', (name, status) => {
    expect(statusFromArabicName(name)).toBe(status)
  })

  it('ignores extra spaces', () => {
    expect(statusFromArabicName('  قيد   التنفيذ ')).toBe('InProgress')
  })

  it.each([undefined, null, '', 'unknown'])('returns null for %s', (name) => {
    expect(statusFromArabicName(name)).toBeNull()
  })
})

describe('isCampaignEditable', () => {
  it('allows only new campaigns and campaigns that need changes', () => {
    expect(isCampaignEditable('New')).toBe(true)
    expect(isCampaignEditable('NeedsModification')).toBe(true)
    expect(isCampaignEditable('Approved')).toBe(false)
    expect(isCampaignEditable('Completed')).toBe(false)
    expect(isCampaignEditable(null)).toBe(false)
  })
})
