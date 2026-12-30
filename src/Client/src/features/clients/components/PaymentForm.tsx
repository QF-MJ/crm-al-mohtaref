import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useTranslation } from 'react-i18next'
import { AlertCircle } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { paymentSchema, type PaymentFormValues } from '../schemas/payment.schema'

interface PaymentFormProps {
  courseName: string
  isPending: boolean
  errorMessage: string
  onSubmit: (values: PaymentFormValues) => void
  onCancel: () => void
}

export function PaymentForm({
  courseName,
  isPending,
  errorMessage,
  onSubmit,
  onCancel,
}: PaymentFormProps) {
  const { t } = useTranslation()
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<PaymentFormValues>({
    resolver: zodResolver(paymentSchema),
    defaultValues: { amount: '', receiptUrl: '' },
  })

  return (
    <form
      noValidate
      onSubmit={handleSubmit(onSubmit)}
      aria-label={t('contacts.payment.formLabel', { course: courseName })}
      className="space-y-4 rounded-lg border border-border bg-card p-4"
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="payment-amount">{t('contacts.payment.amount')}</Label>
          <Input
            id="payment-amount"
            inputMode="decimal"
            autoComplete="off"
            autoFocus
            disabled={isPending}
            aria-invalid={Boolean(errors.amount)}
            aria-describedby={errors.amount ? 'payment-amount-error' : undefined}
            className="tabular-nums"
            {...register('amount')}
          />
          {errors.amount?.message && (
            <p id="payment-amount-error" role="alert" className="text-xs text-destructive">
              {t(errors.amount.message)}
            </p>
          )}
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="payment-receipt">
            {t('contacts.payment.receiptUrl')}{' '}
            <span className="font-normal text-muted-foreground">
              {t('contacts.payment.optional')}
            </span>
          </Label>
          <Input
            id="payment-receipt"
            type="url"
            dir="ltr"
            autoComplete="off"
            placeholder="https://"
            disabled={isPending}
            aria-invalid={Boolean(errors.receiptUrl)}
            aria-describedby={errors.receiptUrl ? 'payment-receipt-error' : undefined}
            {...register('receiptUrl')}
          />
          {errors.receiptUrl?.message && (
            <p id="payment-receipt-error" role="alert" className="text-xs text-destructive">
              {t(errors.receiptUrl.message)}
            </p>
          )}
        </div>
      </div>

      {errorMessage && (
        <p
          role="alert"
          className="flex items-start gap-2 rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-800"
        >
          <AlertCircle aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
          {errorMessage}
        </p>
      )}

      <div className="flex gap-2">
        <Button type="submit" size="sm" disabled={isPending}>
          {isPending ? t('contacts.payment.saving') : t('contacts.payment.save')}
        </Button>
        <Button type="button" variant="outline" size="sm" onClick={onCancel} disabled={isPending}>
          {t('actions.cancel')}
        </Button>
      </div>
    </form>
  )
}
