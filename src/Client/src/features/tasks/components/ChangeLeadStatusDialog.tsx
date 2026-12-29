import { useEffect, useId, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { AlertCircle, CheckCircle2, Lock, X } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Select, type SelectOption } from '@/components/ui/select'
import { describeApiError } from '@/api/errors'
import { useUpdateContactStatus, useUpdateLeadStatus } from '../api/tasks.queries'
import {
  LEAD_STATUSES,
  PLACEMENT_ELIGIBLE_STATUS,
  leadStatusBadgeVariant,
  leadStatusFromName,
  type LeadStatusValue,
} from '../leadStatuses'
import {
  SELECTABLE_CONTACT_STATUSES,
  contactStatusBadgeVariant,
  contactStatusFromValue,
  type ContactStatusValue,
} from '../contactStatuses'

interface ChangeLeadStatusDialogProps {
  /** معرّف CampaignLead */
  leadId: string
  studentName: string
  /** الاسم العربي لحالة العميل كما يرسله الباك */
  currentStatus: string
  /** حالة التواصل الحالية إن وصلت من الباك أو من الكاش المحلي */
  currentContactStatus?: string | number
  canChangeLeadStatus?: boolean
  canChangeContactStatus?: boolean
}

const CONTACTED_STATUS: ContactStatusValue = 'Contacted'

/**
 * تعديل حالة التواصل (ContactStatus) وحالة العميل المحتمل (LeadStatus) للـ CampaignLead:
 * - حالة التواصل أولاً وبالأعلى، وتُحدَّث عبر PATCH /api/campaigns/leads/{id}/contact-status
 * - حالة العميل لا تُتاح إلا عندما تكون حالة التواصل المختارة «تم التواصل» (Contacted)،
 *   وتُحدَّث عبر PATCH /api/campaigns/leads/{id}/status
 * يُرسل طلباً فقط لكل حقل تغيّر فعلاً.
 */
export function ChangeLeadStatusDialog({
  leadId,
  studentName,
  currentStatus,
  currentContactStatus,
  canChangeLeadStatus = false,
  canChangeContactStatus = false,
}: ChangeLeadStatusDialogProps) {
  const { t } = useTranslation()
  const baseId = useId()
  const [open, setOpen] = useState(false)
  const [leadStatus, setLeadStatus] = useState<LeadStatusValue | ''>('')
  const [contactStatus, setContactStatus] = useState<ContactStatusValue>('None')
  const [errorMessage, setErrorMessage] = useState('')
  const [isSaving, setIsSaving] = useState(false)
  const isSavingRef = useRef(false)
  const dialogRef = useRef<HTMLDivElement>(null)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const leadMutation = useUpdateLeadStatus()
  const contactMutation = useUpdateContactStatus()

  const currentValue = leadStatusFromName(currentStatus)
  const currentContactValue = contactStatusFromValue(currentContactStatus)
  // القيمة المرجعية للمقارنة عند عدم إرسال السيرفر لحالة التواصل
  const effectiveCurrentContact: ContactStatusValue = currentContactValue ?? 'None'

  // حالة العميل متاحة للاختيار فقط عندما تكون حالة التواصل المختارة «تم التواصل»
  const contactAllowsLeadStatus = !canChangeContactStatus || contactStatus === CONTACTED_STATUS

  const leadChanged =
    canChangeLeadStatus &&
    contactAllowsLeadStatus &&
    leadStatus !== '' &&
    leadStatus !== currentValue
  const contactChanged = canChangeContactStatus && contactStatus !== effectiveCurrentContact
  const canSave = leadChanged || contactChanged

  useEffect(() => {
    if (!open) return
    const trigger = triggerRef.current

    const firstEnabledCombo = dialogRef.current?.querySelector<HTMLButtonElement>(
      '[role="combobox"]:not(:disabled)',
    )
    firstEnabledCombo?.focus()

    // الاستماع في مرحلة capture يسبق معالج Select الذي يغيّر aria-expanded فوراً،
    // فنميّز بين إغلاق القائمة المنسدلة (لا نغلق النافذة) وإغلاق النافذة نفسها.
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || isSavingRef.current) return
      if (dialogRef.current?.querySelector('[role="combobox"][aria-expanded="true"]')) return
      setOpen(false)
    }
    window.addEventListener('keydown', onKey, true)
    return () => {
      window.removeEventListener('keydown', onKey, true)
      trigger?.focus()
    }
  }, [open])

  const closeDialog = () => {
    if (!isSaving) setOpen(false)
  }

  const openDialog = () => {
    setContactStatus(currentContactValue ?? 'None')
    setLeadStatus(currentValue ?? '')
    setErrorMessage('')
    isSavingRef.current = false
    setIsSaving(false)
    setOpen(true)
  }

  const handleContactStatusChange = (value: string) => {
    const nextContact = value as ContactStatusValue
    setContactStatus(nextContact)
    // إن عدل حالة التواصل بعيداً عن «تم التواصل» نُرجع حالة العميل لقيمتها الحالية ونقفلها
    if (nextContact !== CONTACTED_STATUS) {
      setLeadStatus(currentValue ?? '')
    }
  }

  const save = async () => {
    if (!canSave || isSaving) return
    setErrorMessage('')
    isSavingRef.current = true
    setIsSaving(true)

    const jobs: Array<{ fallbackKey: string; run: () => Promise<unknown> }> = []
    if (contactChanged) {
      jobs.push({
        fallbackKey: 'tasks.contactStatusUpdateFailed',
        run: () =>
          contactMutation.mutateAsync({ leadId, status: contactStatus as ContactStatusValue }),
      })
    }
    if (leadChanged) {
      jobs.push({
        fallbackKey: 'tasks.leadStatusUpdateFailed',
        run: () => leadMutation.mutateAsync({ leadId, status: leadStatus as LeadStatusValue }),
      })
    }

    try {
      const results = await Promise.allSettled(jobs.map((job) => job.run()))
      const failedIndex = results.findIndex((result) => result.status === 'rejected')
      if (failedIndex === -1) {
        toast.success(
          t(
            leadChanged && contactChanged
              ? 'tasks.leadStatusesUpdated'
              : contactChanged
                ? 'tasks.contactStatusUpdated'
                : 'tasks.leadStatusUpdated',
          ),
        )
        setOpen(false)
        return
      }

      const failed = results[failedIndex]
      if (failed.status === 'rejected') {
        setErrorMessage(describeApiError(failed.reason, t, jobs[failedIndex].fallbackKey))
      }
    } finally {
      isSavingRef.current = false
      setIsSaving(false)
    }
  }

  const leadOptions: SelectOption[] = [
    ...(leadStatus === '' ? [{ value: '', label: currentStatus || '—', disabled: true }] : []),
    ...LEAD_STATUSES.map((item) => ({
      value: item.value,
      label: t(`tasks.leadStatus.${item.value}`),
    })),
  ]
  const contactOptions: SelectOption[] = [
    // إن كانت الحالة الحالية «قيد التواصل» نعرضها للقراءة فقط حتى يغيّرها المستخدم، ولا تُتاح لإعادة اختيارها
    ...(contactStatus === 'Contacting'
      ? [{ value: 'Contacting', label: t('tasks.contactStatus.Contacting') }]
      : []),
    ...SELECTABLE_CONTACT_STATUSES.map((item) => ({
      value: item.value,
      label: t(`tasks.contactStatus.${item.value}`),
    })),
  ]

  const showPlacementHint =
    canChangeLeadStatus &&
    contactAllowsLeadStatus &&
    leadStatus === PLACEMENT_ELIGIBLE_STATUS &&
    currentValue !== PLACEMENT_ELIGIBLE_STATUS

  const titleId = `${baseId}-title`
  const descriptionId = `${baseId}-description`
  const contactHeadingId = `${baseId}-contact-heading`
  const leadHeadingId = `${baseId}-lead-heading`

  return (
    <>
      <Button
        ref={triggerRef}
        type="button"
        variant="outline"
        size="sm"
        className="h-7 shrink-0 gap-1.5 px-2.5 text-xs"
        onClick={openDialog}
        aria-haspopup="dialog"
        aria-label={t('tasks.changeLeadStatusFor', { student: studentName })}
        title={t('tasks.changeLeadStatusFor', { student: studentName })}
      >
        {t('tasks.changeLeadStatus')}
      </Button>

      {open &&
        // Portal إلى document.body لأن حاوية الصفحة (.ui-page-enter) تبقي transform فعّالاً
        // وتجعل position: fixed محصوراً بارتفاع الصفحة بدل الشاشة.
        createPortal(
          <div
            className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/40 p-4"
            role="presentation"
            onClick={closeDialog}
          >
            <div
              ref={dialogRef}
              role="dialog"
              aria-modal="true"
              aria-labelledby={titleId}
              aria-describedby={descriptionId}
              className="max-h-[calc(100dvh-2rem)] w-full max-w-md overflow-y-auto rounded-lg border bg-card p-5 text-card-foreground shadow-lg"
              onClick={(event) => event.stopPropagation()}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <h2 id={titleId} className="text-base font-semibold">
                    {t('tasks.changeLeadStatusTitle')}
                  </h2>
                  <p id={descriptionId} className="mt-1 text-sm text-muted-foreground">
                    {t('tasks.changeLeadStatusMessage', { student: studentName })}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={closeDialog}
                  disabled={isSaving}
                  aria-label={t('actions.close')}
                  className="-m-1 shrink-0 rounded-md p-1 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40 disabled:opacity-50"
                >
                  <X aria-hidden="true" className="size-4" />
                </button>
              </div>

              <div className="mt-5 space-y-5">
                {/* 1) حالة التواصل دائماً بالأعلى */}
                {canChangeContactStatus && (
                  <section aria-labelledby={contactHeadingId} className="space-y-2">
                    <div className="flex items-center justify-between gap-3">
                      <h3 id={contactHeadingId} className="text-sm font-semibold">
                        {t('tasks.contactStatusField')}
                      </h3>
                      <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
                        {t('tasks.leadStatusCurrent')}:
                        {currentContactValue ? (
                          <Badge variant={contactStatusBadgeVariant(currentContactValue)}>
                            {t(`tasks.contactStatus.${currentContactValue}`)}
                          </Badge>
                        ) : (
                          <Badge variant="neutral" dot={false}>
                            {t('tasks.contactStatusNotSet')}
                          </Badge>
                        )}
                      </span>
                    </div>
                    <Select
                      aria-labelledby={contactHeadingId}
                      value={contactStatus}
                      onValueChange={handleContactStatusChange}
                      options={contactOptions}
                      disabled={isSaving}
                    />
                  </section>
                )}

                {canChangeContactStatus && canChangeLeadStatus && (
                  <div className="border-t border-border" />
                )}

                {/* 2) حالة العميل تُفعَّل فقط عند اختيار «تم التواصل» */}
                {canChangeLeadStatus && (
                  <section aria-labelledby={leadHeadingId} className="space-y-2">
                    <div className="flex items-center justify-between gap-3">
                      <h3 id={leadHeadingId} className="text-sm font-semibold">
                        {t('tasks.leadStatusField')}
                      </h3>
                      <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
                        {t('tasks.leadStatusCurrent')}:
                        <Badge variant={leadStatusBadgeVariant(currentStatus)}>
                          {currentValue
                            ? t(`tasks.leadStatus.${currentValue}`)
                            : currentStatus || '—'}
                        </Badge>
                      </span>
                    </div>
                    <Select
                      aria-labelledby={leadHeadingId}
                      value={leadStatus}
                      onValueChange={(value) => setLeadStatus(value as LeadStatusValue)}
                      options={leadOptions}
                      disabled={isSaving || !contactAllowsLeadStatus}
                    />

                    {!contactAllowsLeadStatus && (
                      <p className="flex items-start gap-1.5 rounded-lg bg-amber-500/10 px-3 py-2 text-xs leading-5 text-amber-800 dark:text-amber-300">
                        <Lock aria-hidden="true" className="mt-0.5 size-3.5 shrink-0" />
                        {t('tasks.leadStatusRequiresContacted')}
                      </p>
                    )}

                    {showPlacementHint && (
                      <p className="flex items-start gap-1.5 rounded-lg bg-primary/10 px-3 py-2 text-xs leading-5 text-primary">
                        <CheckCircle2 aria-hidden="true" className="mt-0.5 size-3.5 shrink-0" />
                        {t('tasks.leadStatusPlacementHint')}
                      </p>
                    )}
                  </section>
                )}
              </div>

              {errorMessage && (
                <p
                  role="alert"
                  className="mt-4 flex items-start gap-2 rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive"
                >
                  <AlertCircle aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
                  {errorMessage}
                </p>
              )}

              <div className="mt-5 flex justify-end gap-2 border-t border-border pt-4">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={closeDialog}
                  disabled={isSaving}
                >
                  {t('actions.cancel')}
                </Button>
                <Button
                  type="button"
                  size="sm"
                  onClick={() => void save()}
                  disabled={!canSave || isSaving}
                >
                  {isSaving ? t('tasks.saving') : t('tasks.saveLeadStatus')}
                </Button>
              </div>
            </div>
          </div>,
          document.body,
        )}
    </>
  )
}
