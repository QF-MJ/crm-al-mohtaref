import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { AlertCircle, Eye, EyeOff, LoaderCircle, ShieldCheck } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { loginSchema, type LoginForm as LoginFormValues } from '../schemas/login.schema'

interface LoginFormProps {
  onSubmit: (values: LoginFormValues) => void
  isPending: boolean
  errorMessage?: string
}

const REMEMBER_KEY = 'crm-login-remember'
const REMEMBERED_ACCOUNT_KEY = 'crm-login-account'

function readRemember(): boolean {
  try {
    return localStorage.getItem(REMEMBER_KEY) === '1'
  } catch {
    return false
  }
}

function readRememberedAccount(): string {
  try {
    if (readRemember()) return localStorage.getItem(REMEMBERED_ACCOUNT_KEY) ?? ''
  } catch {
    /* storage unavailable */
  }
  return ''
}

function persistRememberedAccount(remember: boolean, accountName: string) {
  try {
    if (remember) {
      localStorage.setItem(REMEMBER_KEY, '1')
      localStorage.setItem(REMEMBERED_ACCOUNT_KEY, accountName)
    } else {
      localStorage.removeItem(REMEMBER_KEY)
      localStorage.removeItem(REMEMBERED_ACCOUNT_KEY)
    }
  } catch {
    /* storage unavailable */
  }
}

export function LoginForm({ onSubmit, isPending, errorMessage }: LoginFormProps) {
  const { t } = useTranslation('auth')
  const [showPassword, setShowPassword] = useState(false)
  const [capsLockOn, setCapsLockOn] = useState(false)
  const [forgotOpen, setForgotOpen] = useState(false)
  const [remember, setRemember] = useState(readRemember)
  const [shake, setShake] = useState(false)
  const lastErrorRef = useRef('')

  const {
    register,
    handleSubmit,
    setFocus,
    formState: { errors },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { accountName: readRememberedAccount(), password: '' },
  })

  useEffect(() => {
    setFocus('accountName')
  }, [setFocus])

  // ���� ����� ��� ���� ����� ��� ����� ���
  useEffect(() => {
    if (errorMessage && errorMessage !== lastErrorRef.current) {
      setShake(false)
      const id = requestAnimationFrame(() => setShake(true))
      lastErrorRef.current = errorMessage
      return () => cancelAnimationFrame(id)
    }
    lastErrorRef.current = errorMessage ?? ''
  }, [errorMessage])

  const handleCapsLock = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (typeof event.getModifierState === 'function') {
      setCapsLockOn(event.getModifierState('CapsLock'))
    }
  }

  const accountError = errors.accountName ? t('required') : undefined
  const passwordError = errors.password ? t('required') : undefined

  const submit = handleSubmit((values) => {
    persistRememberedAccount(remember, values.accountName)
    onSubmit(values)
  })

  return (
    <form
      onSubmit={submit}
      noValidate
      className={`w-full${shake ? ' login-form--shake' : ''}`}
      onAnimationEnd={() => setShake(false)}
    >
      <header className="space-y-1.5">
        <p className="inline-flex items-center gap-2 text-xs font-medium text-muted-foreground">
          <span aria-hidden="true" className="size-1.5 rounded-full bg-primary" />
          {t('formEyebrow')}
        </p>
        <h1 className="text-[1.65rem] font-bold leading-tight text-foreground">{t('title')}</h1>
        <p className="text-sm leading-6 text-muted-foreground">{t('subtitle')}</p>
      </header>

      {errorMessage && (
        <div
          role="alert"
          aria-live="polite"
          className="mt-5 flex items-start gap-2.5 rounded-lg border border-destructive/20 bg-destructive/5 px-3.5 py-3 text-sm text-destructive"
        >
          <AlertCircle aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
          <p className="leading-6">{errorMessage}</p>
        </div>
      )}

      <div className="login-fields login-reveal" style={{ '--reveal-i': 2 } as CSSProperties}>
        <div className="login-field">
          <label htmlFor="login-account" className="login-field__label">
            {t('accountName')}
          </label>
          <div className="login-field__control">
            <input
              id="login-account"
              type="text"
              autoComplete="username"
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              disabled={isPending}
              aria-invalid={errors.accountName ? true : undefined}
              aria-describedby="login-account-error"
              className={`login-field__input${accountError ? ' login-field__input--error' : ''}`}
              placeholder={t('accountNamePlaceholder')}
              {...register('accountName')}
            />
          </div>
          <p id="login-account-error" className="login-field__error" role="status" aria-live="polite">
            {accountError ?? ''}
          </p>
        </div>

        <div className="login-field">
          <label htmlFor="login-password" className="login-field__label">
            {t('password')}
          </label>
          <div className="login-field__control">
            <input
              id="login-password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="current-password"
              disabled={isPending}
              aria-invalid={errors.password ? true : undefined}
              aria-describedby="login-password-status"
              className={`login-field__input login-field__input--password${passwordError ? ' login-field__input--error' : ''}`}
              placeholder={t('passwordPlaceholder')}
              onKeyUp={handleCapsLock}
              onKeyDown={handleCapsLock}
              {...register('password', { onBlur: () => setCapsLockOn(false) })}
            />
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              disabled={isPending}
              className="login-field__toggle"
              aria-label={showPassword ? t('hidePassword') : t('showPassword')}
              aria-pressed={showPassword}
              aria-controls="login-password"
            >
              {showPassword ? <EyeOff size={18} aria-hidden="true" /> : <Eye size={18} aria-hidden="true" />}
            </button>
          </div>
          <p
            id="login-password-status"
            className={`login-field__error${capsLockOn && !passwordError ? ' login-field__error--hint' : ''}`}
            role="status"
            aria-live="polite"
          >
            {passwordError ?? (capsLockOn ? t('capsLockOn') : '')}
          </p>
        </div>
      </div>

      <div className="login-meta login-reveal" style={{ '--reveal-i': 3 } as CSSProperties}>
        <label className="login-remember">
          <input
            type="checkbox"
            className="login-remember__input"
            checked={remember}
            onChange={(e) => setRemember(e.target.checked)}
            disabled={isPending}
            name="remember"
          />
          <span className="login-remember__box" aria-hidden="true">
            <svg className="login-remember__check" viewBox="0 0 12 10" width="12" height="10" focusable="false">
              <path
                d="M1 5.2 4.2 8.2 11 1.4"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </span>
          <span className="login-remember__label">{t('rememberMe')}</span>
        </label>

        <button
          type="button"
          className="login-forgot"
          aria-expanded={forgotOpen}
          aria-controls="login-forgot-note"
          onClick={() => setForgotOpen((v) => !v)}
        >
          {t('forgotPassword')}
        </button>

        <p
          id="login-forgot-note"
          className={`login-forgot-note${forgotOpen ? ' login-forgot-note--open' : ''}`}
          role="note"
          aria-hidden={!forgotOpen}
        >
          {t('forgotPasswordHint')}
        </p>
      </div>

      <button
        type="submit"
        disabled={isPending}
        className="mt-6 flex h-11 w-full items-center justify-center gap-2 rounded-md bg-primary text-sm font-semibold text-primary-foreground shadow-sm transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-card disabled:cursor-not-allowed disabled:opacity-60"
      >
        {isPending ? <LoaderCircle size={18} className="animate-spin" aria-hidden="true" /> : null}
        <span>{isPending ? t('submitting') : t('submit')}</span>
      </button>

      <p className="login-form__footer login-reveal" style={{ '--reveal-i': 5 } as CSSProperties}>
        <ShieldCheck size={15} aria-hidden="true" />
        {t('formFooter')}
      </p>
    </form>
  )
}
