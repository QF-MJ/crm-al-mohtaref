import { useEffect, useState } from 'react'

/**
 * يُبقي العنصر mounting لفترة قصيرة بعد إغلاقه حتى تكتمل حركة الخروج.
 * الحالة المنطقية تبقى `open`؛ هذه الأداة تتحكم في العرض فقط.
 */
export function usePresence(open: boolean, duration = 160) {
  const [mounted, setMounted] = useState(open)
  const [visible, setVisible] = useState(open)

  useEffect(() => {
    if (open) {
      setMounted(true)
      setVisible(true)
      return
    }

    setVisible(false)
    const timer = window.setTimeout(() => setMounted(false), duration)
    return () => window.clearTimeout(timer)
  }, [open, duration])

  return { mounted, visible }
}
