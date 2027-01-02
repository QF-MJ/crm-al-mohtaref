import { useTranslation } from 'react-i18next'
import { cn } from '@/lib/utils'
import type { LookupOptions } from '../api/lookups.queries'

export function LoadMoreButton({
  options,
  className,
}: {
  options: Pick<LookupOptions, 'hasMore' | 'loadMore' | 'isLoadingMore'>
  className?: string
}) {
  const { t } = useTranslation()
  if (!options.hasMore) return null
  return (
    <button
      type="button"
      // Keep focus in the search box
      onMouseDown={(event) => event.preventDefault()}
      onClick={options.loadMore}
      disabled={options.isLoadingMore}
      className={cn(
        'h-8 rounded-lg px-3 text-xs font-medium text-primary hover:bg-muted disabled:text-muted-foreground',
        className,
      )}
    >
      {options.isLoadingMore ? t('shell.loadingOptions') : t('shell.loadMore')}
    </button>
  )
}
