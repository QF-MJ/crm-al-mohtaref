import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { ExternalLink, Plus } from 'lucide-react'
import { describeApiError } from '@/api/errors'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { useAccess } from '@/permissions/useAccess'
import { useCreatePayment } from '../api/contacts.queries'
import type { PaymentFormValues } from '../schemas/payment.schema'
import type { StudentEnrollment } from '../types'
import { PaymentForm } from './PaymentForm'

export function EnrollmentPayments({ enrollments }: { enrollments: StudentEnrollment[] }) {
  const { t } = useTranslation()
  const canCreate = useAccess().can('payments.create')
  const [openId, setOpenId] = useState<string | null>(null)
  const [newPaymentId, setNewPaymentId] = useState<string | null>(null)
  const [error, setError] = useState('')
  const mutation = useCreatePayment()

  const toggleForm = (id: string | null) => {
    setError('')
    setOpenId(id)
  }

  const save = (enrollmentId: string, values: PaymentFormValues) => {
    setError('')
    mutation.mutate(
      {
        enrollmentId,
        input: {
          amountPaid: Number(values.amount),
          receiptUrl: values.receiptUrl || undefined,
        },
      },
      {
        onSuccess: (paymentId) => {
          toast.success(t('contacts.payment.saved'))
          setNewPaymentId(paymentId)
          toggleForm(null)
        },
        onError: (requestError) => setError(describeApiError(requestError, t)),
      },
    )
  }

  return (
    <div className="divide-y divide-border">
      {enrollments.map((enrollment) => {
        const courseName = enrollment.courseName || t('contacts.profile.unknownCourse')
        const isOpen = openId === enrollment.id
        return (
          <section key={enrollment.id} className="space-y-3 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-semibold" dir="auto">
                {courseName}
              </h3>
              <div className="flex flex-wrap items-center gap-2">
                {enrollment.totalPayment !== undefined && (
                  <Badge variant="success">
                    {t('contacts.profile.totalPayment', { amount: enrollment.totalPayment })}
                  </Badge>
                )}
                {canCreate && !isOpen && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={mutation.isPending}
                    onClick={() => toggleForm(enrollment.id)}
                  >
                    <Plus aria-hidden="true" />
                    {t('contacts.payment.action')}
                  </Button>
                )}
              </div>
            </div>

            {isOpen && (
              <PaymentForm
                courseName={courseName}
                isPending={mutation.isPending}
                errorMessage={error}
                onSubmit={(values) => save(enrollment.id, values)}
                onCancel={() => toggleForm(null)}
              />
            )}

            {enrollment.payments?.length ? (
              <ul className="space-y-1.5">
                {enrollment.payments.map((payment) => (
                  <li
                    key={payment.id}
                    className={`flex flex-wrap items-center justify-between gap-2 rounded-lg px-3 py-2 text-sm ${
                      payment.id === newPaymentId ? 'bg-brand-soft' : 'bg-muted/50'
                    }`}
                  >
                    <span className="tabular-nums font-medium">{payment.amount}</span>
                    <span className="text-xs text-muted-foreground">
                      {payment.createdByUserName
                        ? t('contacts.profile.addedBy', { name: payment.createdByUserName })
                        : ''}
                    </span>
                    {payment.receiptUrl && (
                      <a
                        href={payment.receiptUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-xs text-primary hover:underline"
                      >
                        <ExternalLink aria-hidden="true" className="size-3.5" />
                        {t('contacts.profile.receipt')}
                      </a>
                    )}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-xs text-muted-foreground">{t('contacts.profile.noPayments')}</p>
            )}
          </section>
        )
      })}
    </div>
  )
}
