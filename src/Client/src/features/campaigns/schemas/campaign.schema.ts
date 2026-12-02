import { z } from 'zod'
import { CAMPAIGN_STATUSES } from '../types'

// نفس قواعد UpdateCampaignCommandValidator في الباك.
// الرسائل مفاتيح ترجمة (campaigns.validation.* أو validation.*).
const isAbsoluteUrl = (value: string) => {
  try {
    const url = new URL(value)
    return url.protocol === 'http:' || url.protocol === 'https:'
  } catch {
    return false
  }
}

export const campaignFormSchema = z.object({
  title: z.string().trim().min(1, 'validation.required').max(200, 'validation.maxLength'),
  description: z.string().trim().max(1000, 'validation.maxLength'),
  status: z.enum(CAMPAIGN_STATUSES, { error: 'validation.required' }),
  trackId: z.string().min(1, 'validation.required'),
  url: z
    .string()
    .trim()
    .min(1, 'validation.required')
    .refine(isAbsoluteUrl, 'campaigns.validation.url'),
  // نص في الحقل ثم نحوله لرقم عند الإرسال، حتى تظهر رسالة واضحة للقيم غير الرقمية
  budget: z
    .string()
    .trim()
    .min(1, 'validation.required')
    .refine((value) => Number.isFinite(Number(value)), 'campaigns.validation.budgetNumber')
    .refine((value) => Number(value) >= 0, 'campaigns.validation.budgetMin'),
  platformIds: z.array(z.string()).min(1, 'campaigns.validation.platformRequired'),
})

export type CampaignFormValues = z.infer<typeof campaignFormSchema>
