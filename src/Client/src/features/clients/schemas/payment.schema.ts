import { z } from 'zod'

export const RECEIPT_URL_MAX = 500

const toLatinDigits = (value: string) =>
  value
    .replace(/[٠-٩]/g, (digit) => String(digit.charCodeAt(0) - 0x0660))
    .replace(/٫/g, '.')
    .replace(/[,٬\s]/g, '')

const isHttpUrl = (value: string) => {
  try {
    return ['http:', 'https:'].includes(new URL(value).protocol)
  } catch {
    return false
  }
}

// Payment.AmountPaid is decimal(18, 2), ReceiptUrl is varchar(500)
export const paymentSchema = z.object({
  amount: z
    .string()
    .transform(toLatinDigits)
    .refine((value) => /^\d{1,16}(\.\d{1,2})?$/.test(value) && Number(value) > 0, {
      message: 'contacts.payment.amountInvalid',
    }),
  receiptUrl: z
    .string()
    .trim()
    .max(RECEIPT_URL_MAX, 'validation.maxLength')
    .refine((value) => value === '' || isHttpUrl(value), {
      message: 'contacts.payment.receiptInvalid',
    }),
})

export type PaymentFormValues = z.infer<typeof paymentSchema>
