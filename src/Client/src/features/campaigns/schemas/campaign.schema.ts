import { z } from 'zod'
import { CAMPAIGN_STATUSES } from '../types'

// نفس قواعد CreateCampaignCommandValidator و UpdateCampaignCommandValidator في الباك.
// الرسائل مفاتيح ترجمة (campaigns.validation.* أو validation.*).
const isAbsoluteUrl = (value: string) => {
  try {
    const url = new URL(value)
    return url.protocol === 'http:' || url.protocol === 'https:'
  } catch {
    return false
  }
}

export const CAMPAIGN_DESCRIPTION_MAX = 2000

export const campaignFormSchema = z.object({
  title: z.string().trim().min(1, 'validation.required').max(200, 'validation.maxLength'),
  description: z.string().trim().max(CAMPAIGN_DESCRIPTION_MAX, 'validation.maxLength'),
  status: z.enum(CAMPAIGN_STATUSES, { error: 'validation.required' }),
  trackId: z.string().min(1, 'validation.required'),
  url: z
    .string()
    .trim()
    .min(1, 'validation.required')
    .max(500, 'validation.maxLength')
    .refine(isAbsoluteUrl, 'campaigns.validation.url'),
  // نص في الحقل ثم نحوله لرقم عند الإرسال، حتى تظهر رسالة واضحة للقيم غير الرقمية
  budget: z
    .string()
    .trim()
    .min(1, 'validation.required')
    .refine((value) => Number.isFinite(Number(value)), 'campaigns.validation.budgetNumber')
    .refine((value) => Number(value) >= 0, 'campaigns.validation.budgetMin')
    // decimal(18,2) في الباك: 16 رقماً قبل الفاصلة ورقمان بعدها كحد أقصى
    .refine((value) => /^\d{1,16}(\.\d{1,2})?$/.test(value), 'campaigns.validation.budgetPrecision'),
  platformIds: z.array(z.string()).min(1, 'campaigns.validation.platformRequired'),
})

export type CampaignFormValues = z.infer<typeof campaignFormSchema>

export const emptyCampaignFormValues: CampaignFormValues = {
  title: '',
  description: '',
  // الإنشاء لا يرسل الحالة: الباك يبدأ كل حملة بـ New
  status: 'New',
  trackId: '',
  url: '',
  budget: '',
  platformIds: [],
}
