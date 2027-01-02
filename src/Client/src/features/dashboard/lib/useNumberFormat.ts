import { useMemo } from 'react'
import { useTranslation } from 'react-i18next'

export function useNumberFormat() {
  const { i18n } = useTranslation()
  return useMemo(() => {
    const format = new Intl.NumberFormat(i18n.language, { maximumFractionDigits: 2 })
    return {
      number: (value: number) => format.format(value),
      // Isolated so the sign stays on the right side inside Arabic text
      percent: (value: number) => `\u2066${format.format(Math.round(value * 10) / 10)}%\u2069`,
    }
  }, [i18n.language])
}
