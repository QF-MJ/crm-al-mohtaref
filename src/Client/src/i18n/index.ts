import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'
import arCommon from './locales/ar/common.json'
import arAuth from './locales/ar/auth.json'
import enCommon from './locales/en/common.json'
import enAuth from './locales/en/auth.json'

export const LANGUAGE_STORAGE_KEY = 'crm-language'

function readStoredLanguage(): 'ar' | 'en' {
  try {
    const v = localStorage.getItem(LANGUAGE_STORAGE_KEY)
    if (v === 'ar' || v === 'en') return v
  } catch {
    /* storage unavailable */
  }
  return 'ar'
}

export function persistLanguage(lng: string) {
  try {
    localStorage.setItem(LANGUAGE_STORAGE_KEY, lng)
  } catch {
    /* storage unavailable */
  }
}

void i18n.use(initReactI18next).init({
  resources: {
    ar: { common: arCommon, auth: arAuth },
    en: { common: enCommon, auth: enAuth },
  },
  lng: readStoredLanguage(),
  fallbackLng: 'ar',
  defaultNS: 'common',
  interpolation: { escapeValue: false },
})

// الاتجاه والعنوان يتبعان اللغة تلقائياً
function applyLanguage(lng: string, animate = true) {
  const root = document.documentElement
  const shouldAnimate = animate && !window.matchMedia('(prefers-reduced-motion: reduce)').matches
  if (shouldAnimate) root.classList.add('ui-language-transition')
  root.lang = lng
  root.dir = lng === 'ar' ? 'rtl' : 'ltr'
  if (shouldAnimate) {
    window.setTimeout(() => root.classList.remove('ui-language-transition'), 160)
  }
  persistLanguage(lng)
  const title = i18n.t('pageTitle', { ns: 'auth', lng })
  if (title && typeof title === 'string') document.title = title
}

applyLanguage(i18n.language, false)
i18n.on('languageChanged', applyLanguage)

export default i18n
