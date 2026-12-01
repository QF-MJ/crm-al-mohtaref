import { useCallback, useEffect, useId, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useForm, useWatch } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import {
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  Check,
  CheckCircle2,
  Eye,
  EyeOff,
  Info,
  KeyRound,
  Loader2,
  Lock,
  ShieldCheck,
  UserRound,
  X,
} from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { PageHeader } from '@/components/common/PageHeader'
import { ErrorState } from '@/components/common/ErrorState'
import { paths } from '@/app/router/paths'
import { describeApiError } from '@/api/errors'
import { useResetUserPassword, useUser } from '../api/users.queries'
import {
  PASSWORD_RULES,
  resetPasswordSchema,
  type ResetPasswordValues,
} from '../schemas/resetPassword.schema'
import type { UserDetail } from '../types'

const displayName = (user: UserDetail) => user.fullName?.trim() || user.accountName

const initials = (name: string) =>
  name
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part.charAt(0))
    .join(' ')

export function ResetUserPasswordPage() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const { userId } = useParams<{ userId: string }>()
  const userQuery = useUser(userId)
  const resetMutation = useResetUserPassword(userId ?? '')

  const [success, setSuccess] = useState(false)
  const [serverError, setServerError] = useState('')
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [pendingValues, setPendingValues] = useState<ResetPasswordValues | null>(null)
  const [showNewPassword, setShowNewPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)

  const newPasswordId = useId()
  const confirmPasswordId = useId()
  const policyId = useId()
  const newPasswordHintId = useId()
  const confirmPasswordHintId = useId()

  const {
    register,
    handleSubmit,
    reset,
    setFocus,
    control,
    formState: { errors, isSubmitted },
  } = useForm<ResetPasswordValues>({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: { newPassword: '', confirmPassword: '' },
    mode: 'onSubmit',
    reValidateMode: 'onChange',
  })

  const newPassword = useWatch({ control, name: 'newPassword' }) ?? ''
  const hasTypedPassword = newPassword.length > 0

  const errorEntries: Array<{
    name: keyof ResetPasswordValues
    labelKey: string
    message: string
  }> = []

  if (errors.newPassword?.message) {
    errorEntries.push({
      name: 'newPassword',
      labelKey: 'users.resetPassword.newPassword',
      message: errors.newPassword.message,
    })
  }
  if (errors.confirmPassword?.message) {
    errorEntries.push({
      name: 'confirmPassword',
      labelKey: 'users.resetPassword.confirmPassword',
      message: errors.confirmPassword.message,
    })
  }

  const closeConfirm = useCallback(() => setConfirmOpen(false), [])

  const openConfirm = (values: ResetPasswordValues) => {
    setServerError('')
    setPendingValues(values)
    setConfirmOpen(true)
  }

  const submitPending = () => {
    if (!pendingValues || resetMutation.isPending) return
    resetMutation.mutate(pendingValues, {
      onSuccess: () => {
        setConfirmOpen(false)
        setPendingValues(null)
        setSuccess(true)
        toast.success(t('users.resetPassword.successToastTitle'), {
          description: t('users.resetPassword.successToastBody'),
        })
      },
      onError: (error) => {
        setConfirmOpen(false)
        setServerError(describeApiError(error, t, 'users.unknownError'))
        toast.error(t('users.resetPassword.failedToast'))
      },
    })
  }

  const startOver = () => {
    reset({ newPassword: '', confirmPassword: '' })
    setSuccess(false)
    setServerError('')
    setShowNewPassword(false)
    setShowConfirmPassword(false)
  }

  if (!userId) {
    return (
      <section className="space-y-4">
        <ErrorState error={{ status: 404, message: t('users.notFound') }} />
        <Link
          to={paths.users}
          className="inline-flex text-sm font-medium text-primary hover:underline"
        >
          {t('users.backToList')}
        </Link>
      </section>
    )
  }

  if (userQuery.isLoading) {
    return (
      <section className="space-y-5">
        <PageHeader breadcrumb={t('users.breadcrumb')} title={t('users.resetPassword.title')} />
        <div className="grid gap-5 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]" aria-busy="true">
          <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-6">
            {Array.from({ length: 6 }, (_, index) => (
              <div key={index} className="h-10 animate-pulse rounded-lg bg-slate-100" />
            ))}
          </div>
          <div className="h-56 animate-pulse rounded-2xl border border-slate-200 bg-white" />
        </div>
      </section>
    )
  }

  if (userQuery.isError || !userQuery.data) {
    return (
      <section className="space-y-5">
        <PageHeader breadcrumb={t('users.breadcrumb')} title={t('users.resetPassword.title')} />
        <div className="rounded-2xl border border-slate-200 bg-white">
          <ErrorState error={userQuery.error} onRetry={() => void userQuery.refetch()} />
        </div>
        <Link
          to={paths.users}
          className="inline-flex text-sm font-medium text-primary hover:underline"
        >
          {t('users.backToList')}
        </Link>
      </section>
    )
  }

  const user = userQuery.data
  const name = displayName(user)
  const departments = [...new Set(user.permissions.map((item) => item.departmentName))]
  const roles = [...new Set(user.permissions.map((item) => item.roleName))]

  if (success) {
    return (
      <section className="space-y-5">
        <Link
          to={paths.user(user.id)}
          className="inline-flex items-center gap-2 text-sm font-medium text-primary hover:underline"
        >
          <ArrowRight aria-hidden="true" className="size-4" />
          {t('users.resetPassword.backToProfile')}
        </Link>

        <div className="mx-auto max-w-2xl">
          <div
            role="status"
            aria-live="polite"
            className="rounded-2xl border border-slate-200 bg-white p-6 text-center shadow-sm sm:p-10"
          >
            <span className="mx-auto grid size-14 place-items-center rounded-2xl bg-teal-50 text-teal-700 ring-1 ring-inset ring-teal-200">
              <CheckCircle2 aria-hidden="true" className="size-7" />
            </span>
            <h1 className="mt-4 text-xl font-bold text-slate-900">
              {t('users.resetPassword.successTitle')}
            </h1>
            <p className="mx-auto mt-2 max-w-lg text-sm leading-7 text-slate-500">
              {t('users.resetPassword.successBody', { name })}
            </p>

            <dl className="mt-6 grid gap-3 rounded-xl border border-slate-200 bg-slate-50/60 p-4 text-start sm:grid-cols-2">
              <SummaryItem label={t('users.fullName')} value={name} />
              <SummaryItem label={t('users.username')} value={user.accountName} ltr />
              <SummaryItem label={t('users.email')} value={user.email} ltr />
              <div className="space-y-1">
                <dt className="text-xs text-slate-500">{t('users.status')}</dt>
                <dd>
                  <Badge variant="success" dot>
                    {t('users.resetPassword.sessionEnded')}
                  </Badge>
                </dd>
              </div>
            </dl>

            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              <Link
                to={paths.user(user.id)}
                className="inline-flex h-9 items-center gap-2 rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground hover:bg-primary/90"
              >
                <UserRound aria-hidden="true" className="size-4" />
                {t('users.resetPassword.backToProfile')}
              </Link>
              <Button type="button" variant="outline" onClick={startOver}>
                <KeyRound aria-hidden="true" />
                {t('users.resetPassword.resetAnother')}
              </Button>
            </div>

            <p className="mt-5 text-xs leading-6 text-slate-400">
              {t('users.resetPassword.successFootnote')}
            </p>
          </div>
        </div>
      </section>
    )
  }

  return (
    <section className="space-y-5">
      <Link
        to={paths.user(user.id)}
        className="inline-flex items-center gap-2 text-sm font-medium text-primary hover:underline"
      >
        <ArrowRight aria-hidden="true" className="size-4" />
        {t('users.resetPassword.backToProfile')}
      </Link>

      <PageHeader
        breadcrumb={t('users.resetPassword.breadcrumb', { name })}
        title={t('users.resetPassword.title')}
        description={t('users.resetPassword.subtitle', { name })}
      />

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
        <form
          noValidate
          onSubmit={handleSubmit(openConfirm, (fieldErrors) => {
            const first = (['newPassword', 'confirmPassword'] as const).find(
              (field) => fieldErrors[field],
            )
            if (first) setFocus(first)
          })}
          aria-busy={resetMutation.isPending}
          className="space-y-5 self-start rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7"
        >
          {/* يربط مديري كلمات المرور الحقلين بالحساب المستهدف بدل حساب المدير الحالي */}
          <input
            type="text"
            name="username"
            autoComplete="username"
            value={user.accountName}
            readOnly
            tabIndex={-1}
            aria-hidden="true"
            className="sr-only"
          />

          <div>
            <h2 className="flex items-center gap-2 font-semibold text-slate-900">
              <KeyRound aria-hidden="true" className="size-4 text-slate-400" />
              {t('users.resetPassword.newPasswordCardTitle')}
            </h2>
            <p className="mt-1 text-xs leading-6 text-slate-500">
              {t('users.resetPassword.requiredHint')}
            </p>
          </div>

          {serverError && (
            <div
              role="alert"
              className="flex items-start gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
            >
              <AlertCircle aria-hidden="true" className="mt-0.5 size-[18px] shrink-0" />
              <div>
                <strong className="font-semibold">{t('users.resetPassword.failedToast')}</strong>
                <p className="mt-1 leading-6">{serverError}</p>
              </div>
            </div>
          )}

          <div
            role="note"
            className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900"
          >
            <AlertTriangle aria-hidden="true" className="mt-0.5 size-[18px] shrink-0" />
            <div>
              <strong className="font-semibold">
                {t('users.resetPassword.sessionWarningTitle')}
              </strong>
              <p className="mt-1 leading-6 text-amber-900/90">
                {t('users.resetPassword.sessionWarningBody')}
              </p>
            </div>
          </div>

          {isSubmitted && errorEntries.length > 0 && (
            <div
              role="alert"
              className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-rose-800"
            >
              <h3 className="flex items-center gap-2 text-sm font-semibold">
                <AlertTriangle aria-hidden="true" className="size-4" />
                {t('users.resetPassword.validationTitle')}
              </h3>
              <ul className="mt-2 space-y-1.5 text-sm">
                {errorEntries.map((entry) => (
                  <li key={entry.name}>
                    <button
                      type="button"
                      onClick={() => setFocus(entry.name)}
                      className="text-start underline-offset-4 hover:underline focus-visible:underline"
                    >
                      {t(entry.labelKey)}: {t(entry.message)}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="space-y-1.5">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <Label htmlFor={newPasswordId}>
                {t('users.resetPassword.newPassword')}{' '}
                <span aria-hidden="true" className="text-destructive">
                  *
                </span>
              </Label>
              <span className="text-xs text-slate-400">{t('users.resetPassword.lengthHint')}</span>
            </div>
            <div className="relative">
              <Input
                id={newPasswordId}
                type={showNewPassword ? 'text' : 'password'}
                dir="ltr"
                autoComplete="new-password"
                maxLength={100}
                disabled={resetMutation.isPending}
                placeholder={t('users.resetPassword.newPasswordPlaceholder')}
                aria-invalid={Boolean(errors.newPassword)}
                aria-describedby={`${newPasswordHintId} ${policyId}`}
                className={`h-10 pe-10 ${
                  errors.newPassword ? 'border-rose-300 focus-visible:ring-rose-200' : ''
                }`}
                {...register('newPassword')}
              />
              <button
                type="button"
                onClick={() => setShowNewPassword((value) => !value)}
                aria-label={
                  showNewPassword
                    ? t('users.resetPassword.hideNewPassword')
                    : t('users.resetPassword.showNewPassword')
                }
                aria-pressed={showNewPassword}
                aria-controls={newPasswordId}
                disabled={resetMutation.isPending}
                className="absolute inset-y-0 end-0 grid w-10 place-items-center rounded-e-lg text-slate-400 transition-colors hover:text-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50 disabled:opacity-50"
              >
                {showNewPassword ? (
                  <EyeOff aria-hidden="true" className="size-4" />
                ) : (
                  <Eye aria-hidden="true" className="size-4" />
                )}
              </button>
            </div>
            <p id={newPasswordHintId} className="text-xs text-slate-400">
              {t('users.resetPassword.newPasswordHint')}
            </p>
            {errors.newPassword?.message && (
              <p role="alert" className="text-sm text-destructive">
                {t(errors.newPassword.message)}
              </p>
            )}

            <ul
              id={policyId}
              aria-label={t('users.resetPassword.policy.title')}
              className="mt-3 grid gap-1.5 rounded-xl border border-slate-200 bg-slate-50/60 p-3 sm:grid-cols-2"
            >
              <li className="col-span-full flex items-center gap-2 text-xs font-medium text-slate-600">
                <ShieldCheck aria-hidden="true" className="size-3.5" />
                {t('users.resetPassword.policy.title')}
              </li>
              {PASSWORD_RULES.map((rule) => {
                const ok = rule.test(newPassword)
                const stateClass = ok
                  ? 'text-teal-800'
                  : hasTypedPassword
                    ? 'text-rose-700'
                    : 'text-slate-500'
                return (
                  <li key={rule.id} className={`flex items-center gap-2 text-xs ${stateClass}`}>
                    <span
                      aria-hidden="true"
                      className={`grid size-4 shrink-0 place-items-center rounded-full ${
                        ok
                          ? 'bg-teal-100 text-teal-800'
                          : hasTypedPassword
                            ? 'bg-rose-100 text-rose-700'
                            : 'bg-slate-200 text-slate-500'
                      }`}
                    >
                      {ok ? (
                        <Check className="size-2.5" strokeWidth={3} />
                      ) : hasTypedPassword ? (
                        <X className="size-2.5" strokeWidth={3} />
                      ) : (
                        <span className="size-1 rounded-full bg-current" />
                      )}
                    </span>
                    {t(rule.labelKey)}
                  </li>
                )
              })}
            </ul>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor={confirmPasswordId}>
              {t('users.resetPassword.confirmPassword')}{' '}
              <span aria-hidden="true" className="text-destructive">
                *
              </span>
            </Label>
            <div className="relative">
              <Input
                id={confirmPasswordId}
                type={showConfirmPassword ? 'text' : 'password'}
                dir="ltr"
                autoComplete="new-password"
                maxLength={100}
                disabled={resetMutation.isPending}
                placeholder={t('users.resetPassword.confirmPasswordPlaceholder')}
                aria-invalid={Boolean(errors.confirmPassword)}
                aria-describedby={confirmPasswordHintId}
                className={`h-10 pe-10 ${
                  errors.confirmPassword ? 'border-rose-300 focus-visible:ring-rose-200' : ''
                }`}
                {...register('confirmPassword')}
              />
              <button
                type="button"
                onClick={() => setShowConfirmPassword((value) => !value)}
                aria-label={
                  showConfirmPassword
                    ? t('users.resetPassword.hideConfirmPassword')
                    : t('users.resetPassword.showConfirmPassword')
                }
                aria-pressed={showConfirmPassword}
                aria-controls={confirmPasswordId}
                disabled={resetMutation.isPending}
                className="absolute inset-y-0 end-0 grid w-10 place-items-center rounded-e-lg text-slate-400 transition-colors hover:text-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50 disabled:opacity-50"
              >
                {showConfirmPassword ? (
                  <EyeOff aria-hidden="true" className="size-4" />
                ) : (
                  <Eye aria-hidden="true" className="size-4" />
                )}
              </button>
            </div>
            <p id={confirmPasswordHintId} className="text-xs text-slate-400">
              {t('users.resetPassword.confirmPasswordHint')}
            </p>
            {errors.confirmPassword?.message && (
              <p role="alert" className="text-sm text-destructive">
                {t(errors.confirmPassword.message)}
              </p>
            )}
          </div>

          <div className="sticky bottom-0 z-10 -mx-5 -mb-5 mt-2 flex flex-col gap-3 border-t border-slate-100 bg-white/95 px-5 py-4 backdrop-blur sm:static sm:mx-0 sm:mb-0 sm:flex-row sm:items-center sm:justify-between sm:bg-transparent sm:px-0 sm:py-0 sm:pt-5">
            <span className="flex items-center gap-2 text-xs text-slate-400">
              {resetMutation.isPending ? (
                <>
                  <Loader2 aria-hidden="true" className="size-3.5 animate-spin" />
                  {t('users.resetPassword.submittingNote')}
                </>
              ) : (
                <>
                  <Lock aria-hidden="true" className="size-3.5" />
                  {t('users.resetPassword.privacyNote')}
                </>
              )}
            </span>
            <div className="flex gap-3">
              <Button type="submit" disabled={resetMutation.isPending}>
                {resetMutation.isPending ? (
                  <>
                    <Loader2 aria-hidden="true" className="animate-spin" />
                    {t('users.resetPassword.submitting')}
                  </>
                ) : (
                  <>
                    <KeyRound aria-hidden="true" />
                    {t('users.resetPassword.submit')}
                  </>
                )}
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => navigate(paths.user(user.id))}
                disabled={resetMutation.isPending}
              >
                {t('actions.cancel')}
              </Button>
            </div>
          </div>
        </form>

        <aside className="space-y-4">
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="flex items-center gap-2 font-semibold text-slate-900">
                <UserRound aria-hidden="true" className="size-4 text-slate-400" />
                {t('users.resetPassword.targetTitle')}
              </h2>
              {user.isActive ? (
                <Badge variant="success" dot>
                  {t('users.active')}
                </Badge>
              ) : (
                <Badge variant="warning" dot>
                  {t('users.inactive')}
                </Badge>
              )}
            </div>

            <div className="mt-4 flex items-center gap-3">
              <span
                aria-hidden="true"
                className="grid size-11 shrink-0 place-items-center rounded-2xl bg-teal-50 text-sm font-bold text-teal-800 ring-1 ring-inset ring-teal-200"
              >
                {initials(name)}
              </span>
              <div className="min-w-0">
                <strong className="block truncate text-sm text-slate-900">{name}</strong>
                <span className="block truncate text-xs text-slate-500" dir="ltr">
                  {user.accountName}
                </span>
              </div>
            </div>

            <dl className="mt-4 space-y-3 text-sm">
              <TargetItem label={t('users.email')} value={user.email} ltr />
              <TargetItem label={t('users.department')} value={departments.join(' · ')} />
              <TargetItem label={t('users.role')} value={roles.join(' · ')} />
            </dl>
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="flex items-center gap-2 font-semibold text-slate-900">
              <Info aria-hidden="true" className="size-4 text-slate-400" />
              {t('users.resetPassword.whatHappensTitle')}
            </h2>
            <ol className="mt-4 space-y-2.5 text-xs leading-6 text-slate-600">
              {(
                [
                  'users.resetPassword.step1',
                  'users.resetPassword.step2',
                  'users.resetPassword.step3',
                ] as const
              ).map((key, index) => (
                <li key={key} className="flex gap-3">
                  <span className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full bg-teal-50 text-[11px] font-bold text-teal-800 ring-1 ring-inset ring-teal-200">
                    {index + 1}
                  </span>
                  <span>{t(key)}</span>
                </li>
              ))}
            </ol>
          </section>

          <div
            role="note"
            className="flex items-start gap-3 rounded-xl border border-sky-200 bg-sky-50 px-4 py-3 text-sm text-sky-900"
          >
            <Info aria-hidden="true" className="mt-0.5 size-[18px] shrink-0" />
            <div>
              <strong className="font-semibold">
                {t('users.resetPassword.inactiveWarningTitle')}
              </strong>
              <p className="mt-1 leading-6 text-sky-900/90">
                {t('users.resetPassword.inactiveWarningBody')}
              </p>
            </div>
          </div>
        </aside>
      </div>

      <ConfirmResetDialog
        open={confirmOpen}
        user={user}
        isPending={resetMutation.isPending}
        onClose={closeConfirm}
        onConfirm={submitPending}
      />
    </section>
  )
}

function SummaryItem({
  label,
  value,
  ltr = false,
}: {
  label: string
  value?: string
  ltr?: boolean
}) {
  return (
    <div className="min-w-0 space-y-1">
      <dt className="text-xs text-slate-500">{label}</dt>
      <dd
        className="truncate text-sm font-medium text-slate-800"
        dir={ltr ? 'ltr' : 'auto'}
        title={value}
      >
        {value?.trim() ? value : '—'}
      </dd>
    </div>
  )
}

function TargetItem({
  label,
  value,
  ltr = false,
}: {
  label: string
  value?: string
  ltr?: boolean
}) {
  return (
    <div className="flex items-start justify-between gap-3">
      <dt className="shrink-0 text-xs text-slate-500">{label}</dt>
      <dd
        className="min-w-0 truncate text-end text-slate-800"
        dir={ltr ? 'ltr' : 'auto'}
        title={value}
      >
        {value?.trim() ? value : '—'}
      </dd>
    </div>
  )
}

interface ConfirmResetDialogProps {
  open: boolean
  user: UserDetail
  isPending: boolean
  onClose: () => void
  onConfirm: () => void
}

function ConfirmResetDialog({
  open,
  user,
  isPending,
  onClose,
  onConfirm,
}: ConfirmResetDialogProps) {
  const { t } = useTranslation()
  const dialogRef = useRef<HTMLDivElement>(null)
  const confirmRef = useRef<HTMLButtonElement>(null)
  const previousFocus = useRef<HTMLElement | null>(null)

  useEffect(() => {
    if (!open) return

    previousFocus.current =
      document.activeElement instanceof HTMLElement ? document.activeElement : null
    confirmRef.current?.focus()

    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        if (!isPending) onClose()
        return
      }

      if (event.key !== 'Tab') return
      const focusable = dialogRef.current?.querySelectorAll<HTMLElement>(
        'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
      )
      if (!focusable || focusable.length === 0) return
      const first = focusable[0]
      const last = focusable[focusable.length - 1]
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault()
        last.focus()
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault()
        first.focus()
      }
    }

    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('keydown', onKeyDown)
      document.body.style.overflow = previousOverflow
      previousFocus.current?.focus()
    }
  }, [open, isPending, onClose])

  if (!open) return null

  const name = displayName(user)

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !isPending) onClose()
      }}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="reset-confirm-title"
        aria-describedby="reset-confirm-description"
        className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl sm:p-6"
      >
        <div className="flex items-start gap-3">
          <span
            aria-hidden="true"
            className="grid size-10 shrink-0 place-items-center rounded-xl bg-teal-50 text-teal-700 ring-1 ring-inset ring-teal-200"
          >
            <KeyRound className="size-5" />
          </span>
          <div>
            <h2 id="reset-confirm-title" className="font-semibold text-slate-900">
              {t('users.resetPassword.confirmTitle')}
            </h2>
            <p id="reset-confirm-description" className="mt-1 text-xs leading-6 text-slate-500">
              {t('users.resetPassword.confirmDescription')}
            </p>
          </div>
        </div>

        <div className="mt-5 rounded-xl border border-slate-200 bg-slate-50/60 p-3">
          <div className="flex items-center gap-3">
            <span
              aria-hidden="true"
              className="grid size-9 shrink-0 place-items-center rounded-xl bg-white text-xs font-bold text-teal-800 ring-1 ring-inset ring-teal-200"
            >
              {initials(name)}
            </span>
            <div className="min-w-0 flex-1">
              <strong className="block truncate text-sm text-slate-900">{name}</strong>
              <span className="block truncate text-xs text-slate-500" dir="ltr">
                {user.accountName} · {user.email}
              </span>
            </div>
            {user.isActive ? (
              <Badge variant="success" dot>
                {t('users.active')}
              </Badge>
            ) : (
              <Badge variant="warning" dot>
                {t('users.inactive')}
              </Badge>
            )}
          </div>
        </div>

        <div
          role="note"
          className="mt-4 flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900"
        >
          <AlertTriangle aria-hidden="true" className="mt-0.5 size-[18px] shrink-0" />
          <div>
            <strong className="font-semibold">
              {t('users.resetPassword.confirmConsequenceTitle')}
            </strong>
            <p className="mt-1 leading-6 text-amber-900/90">
              {t('users.resetPassword.confirmConsequenceBody')}
            </p>
          </div>
        </div>

        <div className="mt-5 flex flex-wrap items-center justify-end gap-3">
          <span className="me-auto hidden text-xs text-slate-400 sm:inline">
            {t('users.resetPassword.confirmHint')}
          </span>
          <Button type="button" variant="outline" onClick={onClose} disabled={isPending}>
            {t('users.resetPassword.back')}
          </Button>
          <Button ref={confirmRef} type="button" onClick={onConfirm} disabled={isPending}>
            {isPending ? (
              <>
                <Loader2 aria-hidden="true" className="animate-spin" />
                {t('users.resetPassword.submitting')}
              </>
            ) : (
              <>
                <Check aria-hidden="true" />
                {t('users.resetPassword.confirmSubmit')}
              </>
            )}
          </Button>
        </div>
      </div>
    </div>
  )
}
