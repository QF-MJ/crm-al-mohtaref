import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { CheckCircle2, Lock } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { ConfirmDialog } from '@/components/common/ConfirmDialog'
import { describeApiError } from '@/api/errors'
import { useUpdateIssueResolutionNote, useUpdateIssueStatus } from '../api/issues.queries'
import { canCloseIssue, canEditResolutionNote } from '../lib/issueStatus'
import { ISSUE_TEXT_MAX } from '../schemas/issue.schema'
import type { IssueDetails } from '../types'

// بطاقة "إغلاق المشكلة" في التصميم: "وثّق الحل النهائي قبل الإغلاق".
// تطابق قواعد الباك:
// - ملاحظة الحل تُكتب أو تُعدّل فقط في حالة "تم الحل" (PATCH .../resolution-note)
// - الإغلاق (PATCH .../status Closed) فقط بعد "تم الحل" ومع ملاحظة حل محفوظة
export function IssueResolutionCard({ issue, canWork }: { issue: IssueDetails; canWork: boolean }) {
  const { t } = useTranslation()
  const noteMutation = useUpdateIssueResolutionNote(issue.id)
  const closeMutation = useUpdateIssueStatus(issue.id)
  const [draft, setDraft] = useState(issue.resolutionNote)
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [closeError, setCloseError] = useState('')
  // بعد الحفظ أو إعادة الجلب نعيد ضبط المسودة على القيمة المحفوظة
  const [synced, setSynced] = useState(issue.resolutionNote)
  if (synced !== issue.resolutionNote) {
    setSynced(issue.resolutionNote)
    setDraft(issue.resolutionNote)
  }

  const editable = canWork && canEditResolutionNote(issue.status)
  const dirty = draft.trim() !== issue.resolutionNote
  const tooLong = draft.length > ISSUE_TEXT_MAX
  // الإغلاق يعتمد على الملاحظة المحفوظة في الباك، وليس على المسودة
  const closeAllowed = canWork && canCloseIssue(issue.status, issue.resolutionNote) && !dirty

  const saveNote = () => {
    if (!dirty || tooLong) return
    noteMutation.mutate(draft.trim() || null, {
      onSuccess: () => toast.success(t('issues.resolution.saved')),
      onError: (error) => toast.error(describeApiError(error, t, 'issues.resolution.saveFailed')),
    })
  }

  const close = () => {
    setCloseError('')
    closeMutation.mutate('Closed', {
      onSuccess: () => {
        setConfirmOpen(false)
        toast.success(t('issues.resolution.closed'))
      },
      onError: (error) =>
        setCloseError(describeApiError(error, t, 'issues.resolution.closeFailed')),
    })
  }

  return (
    <section className="rounded-2xl border border-border bg-card p-5 shadow-sm sm:p-6">
      <h2 className="flex items-center gap-2 font-semibold text-foreground">
        <CheckCircle2 aria-hidden="true" className="size-4 text-muted-foreground" />
        {t('issues.resolution.title')}
      </h2>
      <p className="mt-1 text-xs leading-6 text-muted-foreground">{t('issues.resolution.hint')}</p>

      {editable ? (
        <div className="mt-4 space-y-3">
          <Textarea
            aria-label={t('issues.resolution.title')}
            dir="auto"
            rows={4}
            value={draft}
            maxLength={ISSUE_TEXT_MAX}
            onChange={(event) => setDraft(event.target.value)}
            placeholder={t('issues.resolution.placeholder')}
            disabled={noteMutation.isPending || closeMutation.isPending}
          />
          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={saveNote}
              disabled={!dirty || tooLong || noteMutation.isPending}
            >
              {noteMutation.isPending ? t('issues.saving') : t('issues.resolution.save')}
            </Button>
            <Button
              type="button"
              size="sm"
              onClick={() => {
                setCloseError('')
                setConfirmOpen(true)
              }}
              disabled={!closeAllowed || closeMutation.isPending}
            >
              <Lock aria-hidden="true" />
              {t('issues.resolution.close')}
            </Button>
          </div>
          {!closeAllowed && (
            <p className="text-xs leading-6 text-muted-foreground">
              {dirty ? t('issues.resolution.saveFirst') : t('issues.resolution.noteRequired')}
            </p>
          )}
        </div>
      ) : (
        <div className="mt-4 space-y-2">
          {issue.resolutionNote ? (
            <p
              className="whitespace-pre-line rounded-xl bg-muted/50 p-3 text-sm leading-7 text-foreground"
              dir="auto"
            >
              {issue.resolutionNote}
            </p>
          ) : (
            <p className="text-sm text-muted-foreground">{t('issues.resolution.empty')}</p>
          )}
          {canWork && issue.status !== 'Closed' && (
            <p className="text-xs leading-6 text-muted-foreground">
              {t('issues.resolution.onlyWhenResolved')}
            </p>
          )}
        </div>
      )}

      <ConfirmDialog
        open={confirmOpen}
        title={t('issues.resolution.confirmTitle')}
        confirmLabel={t('issues.resolution.close')}
        pendingLabel={t('issues.saving')}
        isPending={closeMutation.isPending}
        errorMessage={closeError}
        onConfirm={close}
        onCancel={() => setConfirmOpen(false)}
      >
        {t('issues.resolution.confirmBody', { title: issue.title })}
      </ConfirmDialog>
    </section>
  )
}
