import { useCallback, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { ExternalLink, FileSpreadsheet, RefreshCw, Sheet, TriangleAlert } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { ConfirmDialog } from '@/components/common/ConfirmDialog'
import { describeApiError } from '@/api/errors'
import { paths } from '@/app/router/paths'
import { useSyncCampaignSheets, useUpdateCampaignSpreadsheet } from '../api/campaigns.queries'
import {
  canLinkSpreadsheet,
  isValidSpreadsheetId,
  SPREADSHEET_URL_MAX,
  spreadsheetUrl,
  validateSpreadsheetUrl,
} from '../lib/spreadsheet'
import type { CampaignDetails } from '../types'

/**
 * مسار ملف غوغل شيت للحملة (مدير التسويق أو الإدارة):
 * 1) الحملة "معتمدة" ← إضافة رابط الملف (PATCH .../spreadsheet) فتصبح "قيد التنفيذ".
 * 2) مزامنة يدوية بعد تأكيد (POST .../sheets/sync): تضيف تبويبات الملف الجديدة وأسئلتها.
 * 3) كل شيت يفتح صفحته لإعداد الأسئلة.
 */
export function CampaignSheetsSection({ campaign }: { campaign: CampaignDetails }) {
  const { t } = useTranslation()
  const { spreadsheetId, sheets } = campaign
  const linked = Boolean(spreadsheetId)
  const validId = linked && isValidSpreadsheetId(spreadsheetId)
  // الباك لا يمنع تغيير رابط موجود: الشرط فقط "معتمدة" وبلا شيتات (مثلاً أعادها مدير الإدارة إلى "معتمدة")
  const canLink = canLinkSpreadsheet(campaign.status, sheets.length)

  return (
    <section
      aria-labelledby="campaign-sheets-title"
      className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6"
    >
      <h2
        id="campaign-sheets-title"
        className="flex items-center gap-2 font-semibold text-slate-900"
      >
        <FileSpreadsheet aria-hidden="true" className="size-4 text-slate-400" />
        {t('campaigns.sheets.title')}
      </h2>

      <div className="mt-4 space-y-4">
        {linked && (
          <div className="space-y-1">
            <p className="text-xs text-slate-500">{t('campaigns.sheets.linkedFile')}</p>
            {validId ? (
              <a
                href={spreadsheetUrl(spreadsheetId)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-sm font-medium text-primary hover:underline"
              >
                {t('campaigns.sheets.openFile')}
                <ExternalLink aria-hidden="true" className="size-3.5" />
              </a>
            ) : (
              // بيانات التجربة في الباك تحفظ نصاً عشوائياً مكان المعرّف؛ لا نبني منه رابطاً
              <p className="flex items-start gap-2 text-sm text-amber-800">
                <TriangleAlert aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
                {t('campaigns.sheets.invalidId')}
              </p>
            )}
          </div>
        )}

        {canLink ? (
          <SpreadsheetLinkForm campaignId={campaign.id} replacing={linked} />
        ) : (
          !linked && (
            <p className="text-sm leading-6 text-slate-500">
              {t('campaigns.sheets.linkWhenApproved')}
            </p>
          )
        )}

        {linked && (
          <SyncButton campaignId={campaign.id} disabled={!validId} hasSheets={sheets.length > 0} />
        )}

        {linked && (
          <div className="space-y-2 border-t border-slate-100 pt-4">
            <h3 className="text-sm font-medium text-slate-800">
              {t('campaigns.sheets.sheetsList')}
            </h3>
            {sheets.length === 0 ? (
              <p className="text-sm text-slate-500">{t('campaigns.sheets.noSheets')}</p>
            ) : (
              <ul className="space-y-1.5">
                {sheets.map((sheet) => (
                  <li key={sheet.id}>
                    <Link
                      to={paths.campaignSheet(campaign.id, sheet.id)}
                      className="inline-flex items-center gap-2 text-sm font-medium text-primary hover:underline"
                    >
                      <Sheet aria-hidden="true" className="size-4" />
                      <span dir="auto">{sheet.name || t('campaigns.sheets.untitledSheet')}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </div>
    </section>
  )
}

function SpreadsheetLinkForm({
  campaignId,
  replacing,
}: {
  campaignId: string
  /** يوجد رابط سابق: الحفظ يستبدله */
  replacing: boolean
}) {
  const { t } = useTranslation()
  const [url, setUrl] = useState('')
  const [fieldError, setFieldError] = useState('')
  const [serverError, setServerError] = useState('')
  const mutation = useUpdateCampaignSpreadsheet(campaignId)

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const problem = validateSpreadsheetUrl(url)
    setFieldError(problem ? t(`campaigns.sheets.urlErrors.${problem}`) : '')
    setServerError('')
    if (problem) return
    mutation.mutate(url.trim(), {
      onSuccess: () => toast.success(t('campaigns.sheets.linkSaved')),
      // 403/404 هنا من غوغل: الملف غير موجود أو غير مشارك مع حساب الخدمة، ورسالة الباك تشرح ذلك
      onError: (error) => setServerError(describeApiError(error, t, 'campaigns.sheets.linkFailed')),
    })
  }

  return (
    <form onSubmit={submit} noValidate className="space-y-2">
      <label htmlFor="spreadsheet-url" className="text-sm font-medium text-slate-800">
        {replacing ? t('campaigns.sheets.urlLabelReplace') : t('campaigns.sheets.urlLabel')}
      </label>
      <Input
        id="spreadsheet-url"
        dir="ltr"
        type="url"
        inputMode="url"
        value={url}
        maxLength={SPREADSHEET_URL_MAX}
        placeholder="https://docs.google.com/spreadsheets/d/..."
        aria-invalid={Boolean(fieldError)}
        aria-describedby="spreadsheet-url-hint"
        onChange={(event) => {
          setUrl(event.target.value)
          setFieldError('')
        }}
      />
      {fieldError ? (
        <p className="text-xs text-destructive">{fieldError}</p>
      ) : (
        <p id="spreadsheet-url-hint" className="text-xs leading-6 text-slate-500">
          {t('campaigns.sheets.urlHint')}
        </p>
      )}
      {serverError && (
        <p role="alert" className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-800">
          {serverError}
        </p>
      )}
      <Button type="submit" size="sm" disabled={mutation.isPending}>
        {mutation.isPending ? t('campaigns.sheets.saving') : t('campaigns.sheets.saveLink')}
      </Button>
    </form>
  )
}

function SyncButton({
  campaignId,
  disabled,
  hasSheets,
}: {
  campaignId: string
  disabled: boolean
  hasSheets: boolean
}) {
  const { t } = useTranslation()
  const [open, setOpen] = useState(false)
  const [errorMessage, setErrorMessage] = useState('')
  const mutation = useSyncCampaignSheets(campaignId)

  const close = useCallback(() => setOpen(false), [])

  const confirm = () => {
    setErrorMessage('')
    mutation.mutate(undefined, {
      onSuccess: () => {
        toast.success(t('campaigns.sheets.syncDone'))
        setOpen(false)
      },
      onError: (error) =>
        setErrorMessage(describeApiError(error, t, 'campaigns.sheets.syncFailed')),
    })
  }

  return (
    <div className="space-y-1">
      <Button
        type="button"
        variant="outline"
        size="sm"
        disabled={disabled}
        onClick={() => {
          setErrorMessage('')
          setOpen(true)
        }}
      >
        <RefreshCw aria-hidden="true" />
        {t('campaigns.sheets.sync')}
      </Button>
      <p className="text-xs leading-6 text-slate-500">
        {hasSheets ? t('campaigns.sheets.syncAgainHint') : t('campaigns.sheets.syncHint')}
      </p>

      <ConfirmDialog
        open={open}
        title={t('campaigns.sheets.syncConfirmTitle')}
        confirmLabel={t('campaigns.sheets.syncConfirm')}
        pendingLabel={t('campaigns.sheets.syncing')}
        isPending={mutation.isPending}
        errorMessage={errorMessage}
        onConfirm={confirm}
        onCancel={close}
      >
        <p>{t('campaigns.sheets.syncConfirmMessage')}</p>
        <p className="font-medium text-amber-800">{t('campaigns.sheets.syncConfirmLock')}</p>
      </ConfirmDialog>
    </div>
  )
}
