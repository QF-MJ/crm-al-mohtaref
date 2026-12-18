import { ArrowLeft, ArrowRight } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Button } from '@/components/ui/button'

interface PaginationProps {
  pageNumber: number
  hasNextPage: boolean
  onPrevious: () => void
  onNext: () => void
  isFetching?: boolean
  summary?: string
}

// الباك لا يرسل عدد الصفحات ولا الإجمالي، لذلك التنقل سابق/تالي فقط
export function Pagination({
  pageNumber,
  hasNextPage,
  onPrevious,
  onNext,
  isFetching = false,
  summary,
}: PaginationProps) {
  const { t, i18n } = useTranslation()
  const rtl = i18n.dir() === 'rtl'
  const PrevIcon = rtl ? ArrowRight : ArrowLeft
  const NextIcon = rtl ? ArrowLeft : ArrowRight

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border px-4 py-3">
      <span className="text-xs text-muted-foreground">
        <span className="font-semibold text-foreground tabular-nums">
          {t('pagination.page', { page: pageNumber })}
        </span>
        {summary && <span className="ms-2">· {summary}</span>}
      </span>
      <div className="flex gap-2">
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={pageNumber <= 1 || isFetching}
          onClick={onPrevious}
        >
          <PrevIcon aria-hidden="true" />
          {t('pagination.previous')}
        </Button>
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={!hasNextPage || isFetching}
          onClick={onNext}
        >
          {t('pagination.next')}
          <NextIcon aria-hidden="true" />
        </Button>
      </div>
    </div>
  )
}
