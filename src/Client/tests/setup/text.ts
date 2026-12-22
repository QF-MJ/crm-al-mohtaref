import i18n from '@/i18n'

/** Returns the text the user sees, and fails if the translation key is missing. */
export function text(key: string, options: Record<string, unknown> = {}): string {
  if (!i18n.exists(key, options)) throw new Error(`Missing translation: ${key}`)
  return i18n.t(key, options)
}
