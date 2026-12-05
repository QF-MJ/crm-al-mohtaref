import { useEffect, useRef } from 'react'
import { useTranslation } from 'react-i18next'
import { Loader2 } from 'lucide-react'

/**
 * علامة غير مرئية في آخر القائمة: عند اقترابها من الشاشة تطلب الصفحة التالية (تمرير لا نهائي).
 * لا تطلب أبداً إذا لم توجد صفحة تالية أو كان هناك طلب جارٍ، فلا يتكرر الاستدعاء.
 */
export function LoadMoreSentinel({
  hasNextPage,
  isFetchingNextPage,
  onLoadMore,
  /** يبدأ الجلب قبل الوصول للنهاية بهذه المسافة حتى لا ينتظر المستخدم */
  rootMargin = '300px',
}: {
  hasNextPage: boolean
  isFetchingNextPage: boolean
  onLoadMore: () => void
  rootMargin?: string
}) {
  const { t } = useTranslation()
  const ref = useRef<HTMLDivElement>(null)
  // آخر دالة تحميل؛ تُحدَّث داخل effect (وليس أثناء الـ render)
  const loadMore = useRef(onLoadMore)
  useEffect(() => {
    loadMore.current = onLoadMore
  }, [onLoadMore])

  useEffect(() => {
    const element = ref.current
    // الـ observer موجود فقط عند وجود صفحة تالية ولا يوجد جلب جارٍ.
    // يُعاد إنشاؤه بعد انتهاء كل جلب: إن بقيت العلامة ظاهرة (صفحة قصيرة) يُطلب التالي مرة واحدة
    if (!element || !hasNextPage || isFetchingNextPage) return
    let fired = false
    const observer = new IntersectionObserver(
      (entries) => {
        if (fired || !entries.some((entry) => entry.isIntersecting)) return
        fired = true
        loadMore.current()
      },
      { rootMargin },
    )
    observer.observe(element)
    return () => observer.disconnect()
  }, [hasNextPage, isFetchingNextPage, rootMargin])

  return (
    <div ref={ref} className="flex min-h-10 items-center justify-center px-4 py-3 text-xs text-slate-500">
      {isFetchingNextPage ? (
        <span className="flex items-center gap-2" role="status">
          <Loader2 aria-hidden="true" className="size-4 animate-spin" />
          {t('pagination.loadingMore')}
        </span>
      ) : !hasNextPage ? (
        <span>{t('pagination.allLoaded')}</span>
      ) : null}
    </div>
  )
}
