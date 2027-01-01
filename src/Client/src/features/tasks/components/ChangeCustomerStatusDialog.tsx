import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { AlertCircle, CheckCircle2, PencilLine } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Select } from '@/components/ui/select'
import { describeApiError } from '@/api/errors'
import { useUpdateContactStatus, useUpdateLeadStatus } from '../api/tasks.queries'
import {
  CONTACT_STATUSES,
  LEAD_STATUSES,
  PLACEMENT_ELIGIBLE_STATUS,
  contactStatusBadgeVariant,
  contactStatusFromName,
  leadStatusBadgeVariant,
  leadStatusFromName,
} from '../leadStatuses'

/** lead = حالة العميل (LeadStatus)، contact = حالة التواصل (ContactStatus) */
export type CustomerStatusKind = 'lead' | 'contact'

interface ChangeCustomerStatusDialogProps {
  kind: CustomerStatusKind
  /** معرّف CampaignLead */
  leadId: string
  studentName: string
  /** الاسم العربي للحالة كما يرسله الباك */
  currentStatus: string | undefined
}

/**
 * تغيير حالة العميل أو حالة التواصل لطالب في الحملة:
 * PATCH /api/campaigns/leads/{id}/status أو /contact-status.
 * الخيارات هي قيم التعداد الكاملة في الباك.
 */
export function ChangeCustomerStatusDialog({
  kind,
  leadId,
  studentName,
  currentStatus,
}: ChangeCustomerStatusDialogProps) {
  const { t } = useTranslation()
  const [open, setOpen] = useState(false)
  const [status, setStatus] = useState('')
  const [errorMessage, setErrorMessage] = useState('')
  const leadMutation = useUpdateLeadStatus()
  const contactMutation = useUpdateContactStatus()
  const isPending = leadMutation.isPending || contactMutation.isPending

  const isLead = kind === 'lead'
  const currentValue = isLead
    ? leadStatusFromName(currentStatus)
    : contactStatusFromName(currentStatus)
  const badgeVariant = isLead
    ? leadStatusBadgeVariant(currentStatus)
    : contactStatusBadgeVariant(currentStatus)
  const values: readonly string[] = (isLead ? LEAD_STATUSES : CONTACT_STATUSES).map(
    (item) => item.value,
  )
  const label = (value: string) => t(`customerStatus.${kind}.${value}`)

  useEffect(() => {
    if (!open) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !isPending) setOpen(false)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, isPending])

  const openDialog = () => {
    setStatus(currentValue ?? '')
    setErrorMessage('')
    setOpen(true)
  }

  const callbacks = {
    onSuccess: () => {
      toast.success(t(`tasks.customerStatus.${kind}.updated`))
      setOpen(false)
    },
    onError: (error: unknown) =>
      setErrorMessage(describeApiError(error, t, `tasks.customerStatus.${kind}.updateFailed`)),
  }

  const save = () => {
    if (!status) return
    setErrorMessage('')
    if (isLead) {
      const value = leadStatusFromName(status)
      if (value) leadMutation.mutate({ leadId, status: value }, callbacks)
    } else {
      const value = contactStatusFromName(status)
      if (value) contactMutation.mutate({ leadId, status: value }, callbacks)
    }
  }

  const unchanged = status !== '' && status === currentValue
  const showPlacementHint =
    isLead && status === PLACEMENT_ELIGIBLE_STATUS && currentValue !== PLACEMENT_ELIGIBLE_STATUS

  const titleId = `${kind}-status-title-${leadId}`
  const descriptionId = `${kind}-status-description-${leadId}`
  const actionLabel = t(`tasks.customerStatus.${kind}.changeFor`, { student: studentName })

  return (
    <>
      <Button
        type="button"
        variant="outline"
        size="sm"
        className="h-7 gap-1.5 px-2 text-xs"
        onClick={openDialog}
        aria-haspopup="dialog"
        aria-label={actionLabel}
        title={actionLabel}
      >
        <PencilLine aria-hidden="true" className="size-3.5" />
        {t(`tasks.customerStatus.${kind}.change`)}
      </Button>

      {open && (
        <div
          className="fixed inset-0 z-50 grid place-items-center bg-black/40 p-4"
          role="presentation"
          onClick={() => {
            if (!isPending) setOpen(false)
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby={titleId}
            aria-describedby={descriptionId}
            className="w-full max-w-md rounded-lg border bg-card p-5 shadow-lg"
            onClick={(event) => event.stopPropagation()}
          >
            <h2 id={titleId} className="text-base font-semibold">
              {t(`tasks.customerStatus.${kind}.title`)}
            </h2>
            <p id={descriptionId} className="mt-1 text-sm text-muted-foreground">
              {t('tasks.customerStatus.message', { student: studentName })}
            </p>

            <div className="mt-4 flex items-center justify-between gap-3 rounded-xl bg-slate-50 px-3 py-2 text-sm">
              <span className="text-slate-500">{t('tasks.customerStatus.current')}</span>
              <Badge variant={badgeVariant}>
                {currentValue ? label(currentValue) : currentStatus || '—'}
              </Badge>
            </div>

            <label className="mt-4 block space-y-1.5 text-xs font-medium text-slate-500">
              <span>{t('tasks.customerStatus.new')}</span>
              <Select
                value={status}
                onValueChange={setStatus}
                options={values.map((value) => ({ value, label: label(value) }))}
                disabled={isPending}
              />
            </label>

            {showPlacementHint && (
              <p className="mt-3 flex items-start gap-2 rounded-xl bg-teal-50 px-3 py-2 text-xs leading-6 text-teal-800">
                <CheckCircle2 aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
                {t('tasks.customerStatus.placementHint')}
              </p>
            )}

            {unchanged && (
              <p className="mt-2 text-xs text-slate-400">{t('tasks.customerStatus.same')}</p>
            )}

            {errorMessage && (
              <p
                role="alert"
                className="mt-3 flex items-start gap-2 rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-800"
              >
                <AlertCircle aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
                {errorMessage}
              </p>
            )}

            <div className="mt-5 flex justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setOpen(false)}
                disabled={isPending}
              >
                {t('actions.cancel')}
              </Button>
              <Button
                type="button"
                size="sm"
                onClick={save}
                disabled={!status || unchanged || isPending}
              >
                {isPending ? t('tasks.saving') : t('tasks.customerStatus.save')}
              </Button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
