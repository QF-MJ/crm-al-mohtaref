import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { AlertCircle, CheckCircle2, PencilLine } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Select } from '@/components/ui/select'
import { describeApiError } from '@/api/errors'
import { useUpdateLeadStatus } from '../api/tasks.queries'
import {
  LEAD_STATUSES,
  PLACEMENT_ELIGIBLE_STATUS,
  leadStatusBadgeVariant,
  leadStatusFromName,
  type LeadStatusValue,
} from '../leadStatuses'

interface ChangeLeadStatusDialogProps {
  /** معرّف CampaignLead */
  leadId: string
  studentName: string
  /** الاسم العربي للحالة كما يرسله الباك */
  currentStatus: string
}

/**
 * تغيير حالة العميل المحتمل (CampaignLead) عبر
 * PATCH /api/campaigns/leads/{id}/status.
 * الباك يحدّث الحالة مباشرة؛ الحالات المتاحة هي تعداد LeadStatus الكامل.
 */
export function ChangeLeadStatusDialog({
  leadId,
  studentName,
  currentStatus,
}: ChangeLeadStatusDialogProps) {
  const { t } = useTranslation()
  const [open, setOpen] = useState(false)
  const [status, setStatus] = useState<LeadStatusValue | ''>('')
  const [errorMessage, setErrorMessage] = useState('')
  const mutation = useUpdateLeadStatus()

  const currentValue = leadStatusFromName(currentStatus)

  useEffect(() => {
    if (!open) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !mutation.isPending) setOpen(false)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, mutation.isPending])

  const openDialog = () => {
    setStatus(currentValue ?? '')
    setErrorMessage('')
    setOpen(true)
  }

  const save = () => {
    if (!status) return
    setErrorMessage('')
    mutation.mutate(
      { leadId, status },
      {
        onSuccess: () => {
          toast.success(t('tasks.leadStatusUpdated'))
          setOpen(false)
        },
        onError: (error) =>
          setErrorMessage(describeApiError(error, t, 'tasks.leadStatusUpdateFailed')),
      },
    )
  }

  const label = (value: LeadStatusValue) => t(`tasks.leadStatus.${value}`)
  const options = LEAD_STATUSES.map((item) => ({
    value: item.value,
    label: label(item.value),
  }))
  const unchanged = status !== '' && status === currentValue
  const showPlacementHint =
    status === PLACEMENT_ELIGIBLE_STATUS && currentValue !== PLACEMENT_ELIGIBLE_STATUS

  const titleId = `lead-status-title-${leadId}`
  const descriptionId = `lead-status-description-${leadId}`

  return (
    <>
      <Button
        type="button"
        variant="outline"
        size="sm"
        className="h-7 gap-1.5 px-2 text-xs"
        onClick={openDialog}
        aria-haspopup="dialog"
        aria-label={t('tasks.changeLeadStatusFor', { student: studentName })}
        title={t('tasks.changeLeadStatusFor', { student: studentName })}
      >
        <PencilLine aria-hidden="true" className="size-3.5" />
        {t('tasks.changeLeadStatus')}
      </Button>

      {open && (
        <div
          className="fixed inset-0 z-50 grid place-items-center bg-black/40 p-4"
          role="presentation"
          onClick={() => {
            if (!mutation.isPending) setOpen(false)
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
              {t('tasks.changeLeadStatusTitle')}
            </h2>
            <p id={descriptionId} className="mt-1 text-sm text-muted-foreground">
              {t('tasks.changeLeadStatusMessage', { student: studentName })}
            </p>

            <div className="mt-4 flex items-center justify-between gap-3 rounded-xl bg-slate-50 px-3 py-2 text-sm">
              <span className="text-slate-500">{t('tasks.leadStatusCurrent')}</span>
              <Badge variant={leadStatusBadgeVariant(currentStatus)}>
                {currentValue ? label(currentValue) : currentStatus || '—'}
              </Badge>
            </div>

            <label className="mt-4 block space-y-1.5 text-xs font-medium text-slate-500">
              <span>{t('tasks.leadStatusNew')}</span>
              <Select
                value={status}
                onValueChange={(value) => setStatus(value as LeadStatusValue)}
                options={options}
                disabled={mutation.isPending}
              />
            </label>

            {showPlacementHint && (
              <p className="mt-3 flex items-start gap-2 rounded-xl bg-teal-50 px-3 py-2 text-xs leading-6 text-teal-800">
                <CheckCircle2 aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
                {t('tasks.leadStatusPlacementHint')}
              </p>
            )}

            {unchanged && (
              <p className="mt-2 text-xs text-slate-400">{t('tasks.leadStatusSame')}</p>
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
                disabled={mutation.isPending}
              >
                {t('actions.cancel')}
              </Button>
              <Button
                type="button"
                size="sm"
                onClick={save}
                disabled={!status || unchanged || mutation.isPending}
              >
                {mutation.isPending ? t('tasks.saving') : t('tasks.saveLeadStatus')}
              </Button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
