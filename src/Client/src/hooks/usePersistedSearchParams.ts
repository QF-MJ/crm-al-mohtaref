import { useCallback, useEffect, useMemo } from 'react'
import { useSearchParams } from 'react-router-dom'

const STORAGE_PREFIX = 'crm:filters:'

function readSaved(storageId: string): string | null {
  try {
    return sessionStorage.getItem(storageId)
  } catch {
    return null
  }
}

function writeSaved(storageId: string, value: string) {
  try {
    if (value) sessionStorage.setItem(storageId, value)
    else sessionStorage.removeItem(storageId)
  } catch {
    // التخزين غير متاح (وضع خاص مثلاً): الرابط وحده يكفي
  }
}

/**
 * يحفظ فلاتر الصفحة في الرابط (?type=...&view=board) وفي sessionStorage:
 * - الرجوع للخلف أو فتح الصفحة من القائمة الجانبية يعيد آخر فلاتر مطبقة.
 * - تُصفَّر فقط عند حفظ فلاتر فارغة (زر "مسح الفلاتر").
 * التحديث يستبدل الرابط الحالي (replace) حتى لا يمتلئ سجل المتصفح بكل بحث.
 */
export function usePersistedSearchParams(pageKey: string) {
  const [searchParams, setSearchParams] = useSearchParams()
  const storageId = STORAGE_PREFIX + pageKey

  // رابط بلا فلاتر + فلاتر محفوظة = عودة للصفحة؛ نستخدم المحفوظ فوراً (بلا طلب إضافي بالقيم الافتراضية)
  const saved = searchParams.size === 0 ? readSaved(storageId) : null
  const current = saved ?? searchParams.toString()

  useEffect(() => {
    if (saved) setSearchParams(new URLSearchParams(saved), { replace: true })
  }, [saved, setSearchParams])

  const params = useMemo(() => new URLSearchParams(current), [current])

  const update = useCallback(
    (next: URLSearchParams) => {
      writeSaved(storageId, next.toString())
      setSearchParams(next, { replace: true })
    },
    [storageId, setSearchParams],
  )

  return [params, update] as const
}

/** يبني URLSearchParams من كائن ويُسقط القيم الفارغة حتى يبقى الرابط قصيراً */
export function toSearchParams(values: Record<string, string | number | boolean | undefined>) {
  const params = new URLSearchParams()
  for (const [key, value] of Object.entries(values)) {
    if (value === undefined || value === '' || value === false) continue
    params.set(key, value === true ? '1' : String(value))
  }
  return params
}
