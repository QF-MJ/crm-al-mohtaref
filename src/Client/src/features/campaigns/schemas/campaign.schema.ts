import { z } from 'zod'

// نفس قواعد CreateCampaignCommandValidator و UpdateCampaignCommandValidator في الباك.
// الرسائل مفاتيح ترجمة (campaigns.validation.* أو validation.*).

export const CAMPAIGN_DESCRIPTION_MAX = 2000

export const campaignFormSchema = z.object({
  title: z.string().trim().min(1, 'validation.required').max(200, 'validation.maxLength'),
  description: z.string().trim().max(CAMPAIGN_DESCRIPTION_MAX, 'validation.maxLength'),
  trackId: z.string().min(1, 'validation.required'),
  // نص في الحقل ثم نحوله لرقم عند الإرسال، حتى تظهر رسالة واضحة للقيم غير الرقمية
  budget: z
    .string()
    .trim()
    .min(1, 'validation.required')
    .refine((value) => Number.isFinite(Number(value)), 'campaigns.validation.budgetNumber')
    .refine((value) => Number(value) >= 0, 'campaigns.validation.budgetMin')
    // decimal(18,2) في الباك: 16 رقماً قبل الفاصلة ورقمان بعدها كحد أقصى
    .refine(
      (value) => /^\d{1,16}(\.\d{1,2})?$/.test(value),
      'campaigns.validation.budgetPrecision',
    ),
  platformIds: z.array(z.string()).min(1, 'campaigns.validation.platformRequired'),
})

export type CampaignFormValues = z.infer<typeof campaignFormSchema>

export const emptyCampaignFormValues: CampaignFormValues = {
  title: '',
  description: '',
  trackId: '',
  budget: '',
  platformIds: [],
}
