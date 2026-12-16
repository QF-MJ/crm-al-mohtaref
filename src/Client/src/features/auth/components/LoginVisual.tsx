import { useTranslation } from 'react-i18next'

/**
 * لوحة مرئية بأسلوب "3D" ناعم مستوحى من Fluent: تدرّجات وطبقات زجاجية
 * وأشكال عائمة بعمق، بألوان هوية المحترف (تيلي/تركواز) مع لمسة دافئة.
 * SVG مستقل (لا صور خارجية) ليتكيّف مع الوضع الفاتح/الداكن.
 */
export function LoginVisual() {
  const { t } = useTranslation('auth')

  return (
    <aside className="login-visual" aria-label={t('heroAriaLabel', { defaultValue: 'بوابة الموظفين' })}>
      <div className="login-visual__bg" aria-hidden="true">
        <span className="login-visual__orb login-visual__orb--a" />
        <span className="login-visual__orb login-visual__orb--b" />
        <span className="login-visual__orb login-visual__orb--c" />
        <span className="login-visual__grid" />
      </div>

      <div className="login-visual__content">
        <p className="login-visual__eyebrow">
          <span className="login-visual__eyebrow-dot" aria-hidden="true" />
          {t('employeePortal')}
        </p>
        <h2 className="login-visual__title">
          {t('heroTitleLine1', { defaultValue: 'مساحة عملك في' })}{' '}
          <span className="login-visual__accent">{t('heroTitleAccent', { defaultValue: 'المحترف' })}</span>
        </h2>
        <p className="login-visual__desc">
          {t('heroDescription', {
            defaultValue:
              'تابع عملك اليومي وأدر المهام والتواصل مع العملاء من مكان واحد آمن ومنظم.',
          })}
        </p>
      </div>

      <div className="login-visual__scene" aria-hidden="true">
        <svg
          className="login-scene"
          viewBox="0 0 720 720"
          role="img"
          aria-hidden="true"
          focusable="false"
        >
          <defs>
            <linearGradient id="lv-sky" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="var(--lv-sky-a)" />
              <stop offset="100%" stopColor="var(--lv-sky-b)" />
            </linearGradient>
            <linearGradient id="lv-primary" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="var(--lv-p1)" />
              <stop offset="100%" stopColor="var(--lv-p2)" />
            </linearGradient>
            <linearGradient id="lv-primary-soft" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="var(--lv-p-soft-a)" />
              <stop offset="100%" stopColor="var(--lv-p-soft-b)" />
            </linearGradient>
            <linearGradient id="lv-warm" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="var(--lv-warm-a)" />
              <stop offset="100%" stopColor="var(--lv-warm-b)" />
            </linearGradient>
            <linearGradient id="lv-glass" x1="0%" y1="0%" x2="30%" y2="100%">
              <stop offset="0%" stopColor="var(--lv-glass-a)" />
              <stop offset="100%" stopColor="var(--lv-glass-b)" />
            </linearGradient>
            <linearGradient id="lv-glass-edge" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="var(--lv-edge-a)" />
              <stop offset="100%" stopColor="var(--lv-edge-b)" />
            </linearGradient>
            <linearGradient id="lv-shine" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#ffffff" stopOpacity="0.9" />
              <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
            </linearGradient>
            <radialGradient id="lv-glow" cx="35%" cy="30%" r="70%">
              <stop offset="0%" stopColor="var(--lv-glow-a)" />
              <stop offset="100%" stopColor="var(--lv-glow-b)" stopOpacity="0" />
            </radialGradient>
            <filter id="lv-blur" x="-20%" y="-20%" width="140%" height="150%">
              <feGaussianBlur in="SourceGraphic" stdDeviation="18" />
            </filter>
            <filter id="lv-shadow" x="-10%" y="-5%" width="130%" height="140%">
              <feDropShadow dx="0" dy="18" stdDeviation="16" floodColor="var(--lv-shadow)" floodOpacity="0.22" />
            </filter>
            <filter id="lv-shadow-soft" x="-10%" y="-5%" width="130%" height="140%">
              <feDropShadow dx="0" dy="10" stdDeviation="10" floodColor="var(--lv-shadow)" floodOpacity="0.14" />
            </filter>
          </defs>

          {/* أرضية ناعمة / ظل المنصة */}
          <ellipse cx="360" cy="560" rx="270" ry="70" fill="var(--lv-floor)" opacity="0.55" filter="url(#lv-blur)" />
          <ellipse cx="360" cy="545" rx="210" ry="34" fill="var(--lv-floor)" opacity="0.35" />

          {/* حلقة خلفية كبيرة */}
          <g className="lv-float lv-float--slow">
            <circle cx="360" cy="330" r="210" fill="none" stroke="var(--lv-ring)" strokeWidth="1.2" />
            <circle cx="360" cy="330" r="210" fill="none" stroke="url(#lv-primary)" strokeWidth="1.2" strokeDasharray="18 22" opacity="0.35" />
            <circle cx="532" cy="210" r="7" fill="var(--lv-p1)" opacity="0.9" />
            <circle cx="188" cy="450" r="5" fill="var(--lv-warm-a)" opacity="0.85" />
          </g>

          {/* المكعب/البطاقة الخلفية الزجاجية */}
          <g className="lv-float lv-float--med" filter="url(#lv-shadow-soft)">
            <g transform="translate(410 150) rotate(12)">
              <rect x="0" y="0" width="170" height="170" rx="28" fill="url(#lv-glass)" stroke="url(#lv-glass-edge)" strokeWidth="1.2" />
              <rect x="14" y="14" width="142" height="142" rx="20" fill="none" stroke="#ffffff" strokeOpacity="0.35" />
              <rect x="28" y="42" width="72" height="8" rx="4" fill="var(--lv-p1)" opacity="0.35" />
              <rect x="28" y="62" width="112" height="6" rx="3" fill="var(--lv-ink)" opacity="0.10" />
              <rect x="28" y="78" width="96" height="6" rx="3" fill="var(--lv-ink)" opacity="0.08" />
              <rect x="28" y="104" width="52" height="38" rx="12" fill="url(#lv-primary-soft)" />
              <rect x="88" y="104" width="52" height="38" rx="12" fill="var(--lv-warm-a)" fillOpacity="0.18" />
            </g>
          </g>

          {/* اللوحة الرئيسية (نافذة/داشبورد) */}
          <g className="lv-float lv-float--main" filter="url(#lv-shadow)">
            <g transform="translate(170 235)">
              {/* جسم البطاقة */}
              <rect x="0" y="0" width="360" height="250" rx="30" fill="url(#lv-glass)" stroke="url(#lv-glass-edge)" strokeWidth="1.4" />
              {/* لمعة علوية */}
              <path d="M30 1 H330 A29 29 0 0 1 359 30 V70 Q200 110 1 70 V30 A29 29 0 0 1 30 1 Z" fill="url(#lv-shine)" opacity="0.55" />
              {/* شريط علوي */}
              <rect x="1" y="1" width="358" height="54" rx="29" fill="var(--lv-glass-top)" />
              <circle cx="34" cy="28" r="5.5" fill="#f06a6a" fillOpacity="0.75" />
              <circle cx="52" cy="28" r="5.5" fill="#f2c14e" fillOpacity="0.8" />
              <circle cx="70" cy="28" r="5.5" fill="#53c79f" fillOpacity="0.8" />
              <rect x="118" y="16" width="124" height="24" rx="12" fill="var(--lv-ink)" fillOpacity="0.05" />
              <rect x="132" y="24" width="54" height="8" rx="4" fill="var(--lv-ink)" fillOpacity="0.12" />

              {/* قائمة جانبية مصغرة */}
              <rect x="24" y="78" width="86" height="148" rx="16" fill="var(--lv-ink)" fillOpacity="0.035" />
              <rect x="36" y="96" width="62" height="26" rx="9" fill="url(#lv-primary)" opacity="0.18" />
              <rect x="48" y="106" width="38" height="6" rx="3" fill="var(--lv-p2)" opacity="0.8" />
              <rect x="48" y="140" width="38" height="6" rx="3" fill="var(--lv-ink)" opacity="0.16" />
              <rect x="48" y="162" width="30" height="6" rx="3" fill="var(--lv-ink)" opacity="0.12" />
              <rect x="48" y="184" width="34" height="6" rx="3" fill="var(--lv-ink)" opacity="0.12" />

              {/* رسم بياني أعمدة */}
              <g transform="translate(132 92)">
                <rect x="0" y="0" width="196" height="86" rx="16" fill="#ffffff" fillOpacity="var(--lv-card-op)" />
                <rect x="16" y="14" width="58" height="6" rx="3" fill="var(--lv-ink)" opacity="0.12" />
                <rect x="16" y="28" width="92" height="5" rx="2.5" fill="var(--lv-ink)" opacity="0.08" />
                <rect x="18" y="54" width="18" height="20" rx="5" fill="url(#lv-primary)" opacity="0.9" />
                <rect x="44" y="44" width="18" height="30" rx="5" fill="url(#lv-primary-soft)" opacity="0.9" />
                <rect x="70" y="36" width="18" height="38" rx="5" fill="url(#lv-warm)" opacity="0.9" />
                <rect x="96" y="48" width="18" height="26" rx="5" fill="var(--lv-p1)" opacity="0.35" />
                <rect x="122" y="56" width="18" height="18" rx="5" fill="var(--lv-ink)" opacity="0.1" />
                <rect x="148" y="40" width="18" height="34" rx="5" fill="url(#lv-primary)" opacity="0.55" />
              </g>
            </g>
          </g>

          {/* لمسات عائمة صغيرة حول المشهد */}
          <g className="lv-float lv-float--slow">
            <circle cx="120" cy="180" r="10" fill="url(#lv-warm)" opacity="0.75" />
            <rect x="560" y="430" width="64" height="64" rx="18" fill="url(#lv-primary-soft)" opacity="0.8" />
            <circle cx="250" cy="120" r="6" fill="var(--lv-p2)" opacity="0.7" />
          </g>
        </svg>
      </div>
    </aside>
  )
}
