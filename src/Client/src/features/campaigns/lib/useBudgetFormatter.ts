import { useMemo } from 'react'
import { useTranslation } from 'react-i18next'

// الباك لا يرسل عملة مع الميزانية، فنعرض الرقم فقط بتنسيق لغة الواجهة
export function useBudgetFormatter() {
  const { i18n } = useTranslation()
  return useMemo(() => {
    const formatter = new Intl.NumberFormat(i18n.language, { maximumFractionDigits: 2 })
    return (value: number | null) => (value === null ? '—' : formatter.format(value))
  }, [i18n.language])
}
