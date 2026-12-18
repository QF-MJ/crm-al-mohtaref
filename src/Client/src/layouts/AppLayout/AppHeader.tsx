import { useTranslation } from 'react-i18next'
import { Menu, Search } from 'lucide-react'
import { AccessBadge } from '@/components/common/AccessBadge'
import { ThemeToggle } from '@/components/common/ThemeToggle'
import { Button } from '@/components/ui/button'
import { NotificationsMenu } from './NotificationsMenu'

interface AppHeaderProps {
  onOpenNavigation: () => void
  onOpenCommand: () => void
}

export function AppHeader({ onOpenNavigation, onOpenCommand }: AppHeaderProps) {
  const { t } = useTranslation()
  const isMac = typeof navigator !== 'undefined' && /mac/i.test(navigator.platform)

  return (
    <header className="sticky top-0 z-30 flex h-16 shrink-0 items-center gap-3 border-b border-border/70 bg-background/80 px-4 backdrop-blur-md sm:px-6 xl:px-8">
      <Button
        type="button"
        variant="ghost"
        size="icon"
        className="lg:hidden"
        onClick={onOpenNavigation}
        aria-label={t('actions.openNavigation')}
        aria-controls="app-navigation"
      >
        <Menu aria-hidden="true" />
      </Button>

      <button
        type="button"
        onClick={onOpenCommand}
        className="group flex h-9 w-full max-w-md items-center gap-2.5 rounded-lg border border-border bg-card px-3 text-sm text-muted-foreground shadow-card outline-none transition-colors hover:border-input hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/50"
      >
        <Search aria-hidden="true" className="size-4 shrink-0" />
        <span className="flex-1 truncate text-start">
          <span className="hidden sm:inline">{t('shell.search')}</span>
          <span className="sm:hidden">{t('shell.searchShort')}</span>
        </span>
        <kbd
          dir="ltr"
          className="hidden items-center gap-0.5 rounded border border-border bg-muted px-1.5 font-sans text-[10px] font-semibold text-muted-foreground sm:inline-flex"
        >
          {isMac ? '⌘' : 'Ctrl'} K
        </kbd>
      </button>

      <div className="ms-auto flex items-center gap-1.5">
        <div className="hidden md:block">
          <AccessBadge />
        </div>
        <NotificationsMenu />
        <ThemeToggle className="hidden sm:inline-flex" />
      </div>
    </header>
  )
}
