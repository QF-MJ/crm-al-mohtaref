import { useState, type CSSProperties } from 'react'
import { Navigate, Outlet } from 'react-router-dom'
import { Languages, Moon, Sun } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import logo from '@/assets/brand/logo.png'
import { useAuthStore } from '@/stores/auth.store'
import { useThemeStore } from '@/stores/theme.store'
import { BrandPanel } from '@/features/auth/components/BrandPanel'
import { Mascot } from '@/features/auth/components/Mascot'
import '@/styles/login.css'

// LoginPage يمرّر حالة الدخول (idle / success / error) لتتفاعل الشخصيات معها
export type LoginMascotStatus = 'idle' | 'success' | 'error'
export type LoginOutletContext = { setMascotStatus: (s: LoginMascotStatus) => void }

// شاشة مقسومة: نموذج في جهة البداية ولوحة الهوية والشخصيات في جهة النهاية (من 1024px)
export function AuthLayout() {
  const { t, i18n } = useTranslation()
  const { t: ta } = useTranslation('auth')
  const user = useAuthStore((state) => state.user)
  const theme = useThemeStore((state) => state.theme)
  const toggleTheme = useThemeStore((state) => state.toggle)
  const [mascotStatus, setMascotStatus] = useState<LoginMascotStatus>('idle')

  if (user) return <Navigate to="/" replace />

  const isAr = i18n.language.startsWith('ar')
  const nextLanguage = isAr ? 'en' : 'ar'
  const languageLabel = isAr ? ta('switchToEnglish') : ta('switchToArabic')
  const themeLabel = theme === 'dark' ? t('actions.lightMode') : t('actions.darkMode')

  return (
    <main className="login-shell">
      <section className="login-form-side" aria-labelledby="login-title">
        <header className="login-topbar">
          <img
            src={logo}
            alt={ta('logoAlt')}
            className="login-brand__logo"
            width={126}
            height={32}
            decoding="async"
          />
          <div className="login-topbar__actions">
            <button
              type="button"
              className="login-ghost-btn login-ghost-btn--lang"
              onClick={() => void i18n.changeLanguage(nextLanguage)}
              aria-label={languageLabel}
              title={languageLabel}
            >
              <Languages size={17} aria-hidden="true" />
              <span className="login-ghost-btn__text">{isAr ? 'EN' : 'عربي'}</span>
            </button>
            <button
              type="button"
              className="login-ghost-btn"
              onClick={toggleTheme}
              aria-label={themeLabel}
              aria-pressed={theme === 'dark'}
              title={themeLabel}
            >
              <span className="login-theme-icon" aria-hidden="true">
                <Sun size={18} className="login-theme-icon__sun" />
                <Moon size={18} className="login-theme-icon__moon" />
              </span>
            </button>
          </div>
        </header>

        <div className="login-form-wrap login-reveal" style={{ '--reveal-i': 1 } as CSSProperties}>
          {/* الشخصيتان مخفيتان خلف البطاقة وتخرجان من الجانبين عند مرور المؤشر */}
          <div className="login-stage" data-status={mascotStatus}>
            <Mascot
              kind="boy"
              src="/login/character-left.png"
              width={366}
              height={477}
              line={mascotStatus === 'success' ? ta('mascotBoySuccess') : ta('mascotBoyLine')}
            />
            <Mascot
              kind="girl"
              src="/login/character-right.png"
              width={789}
              height={1020}
              line={mascotStatus === 'error' ? ta('mascotGirlError') : ta('mascotGirlLine')}
            />
            <div className="login-card">
              <Outlet context={{ setMascotStatus }} />
            </div>
          </div>
        </div>

        <footer className="login-copyright">{ta('copyright')}</footer>
      </section>

      <BrandPanel />
    </main>
  )
}
