import { Link } from 'react-router-dom'
import { Languages, Menu } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import logo from '@/assets/brand/logo.png'
import { paths } from '@/app/router/paths'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { AccessBadge } from '@/components/common/AccessBadge'
import { ThemeToggle } from '@/components/common/ThemeToggle'
import { NotificationsMenu } from './NotificationsMenu'

interface AppHeaderProps {
  className?: string
  navigationExpanded: boolean
  onToggleNavigation: () => void
}

export function AppHeader({ className, navigationExpanded, onToggleNavigation }: AppHeaderProps) {
  const { t, i18n } = useTranslation()
  const nextLanguage = i18n.language.startsWith('ar') ? 'en' : 'ar'

  return (
    <header
      className={cn(
        'sticky top-0 z-30 flex h-14 shrink-0 items-center justify-between gap-3 border-b border-border bg-background px-4 sm:px-6 lg:px-8',
        className,
      )}
    >
      <div className="flex min-w-0 items-center gap-2 lg:hidden">
        <Button
          type="button"
          variant="ghost"
          size="icon"
          onClick={onToggleNavigation}
          aria-label={
            navigationExpanded ? t('actions.closeNavigation') : t('actions.openNavigation')
          }
          aria-expanded={navigationExpanded}
          aria-controls="app-navigation"
        >
          <Menu aria-hidden="true" />
        </Button>
        <Link to={paths.home} aria-label={t('appName')} className="rounded-md">
          <img src={logo} alt="" className="app-logo h-6 w-auto" />
        </Link>
      </div>

      <div className="ms-auto flex items-center gap-1">
        <div className="me-2 hidden md:block">
          <AccessBadge />
        </div>
        <NotificationsMenu />
        <ThemeToggle />
        <Button
          type="button"
          variant="ghost"
          onClick={() => void i18n.changeLanguage(nextLanguage)}
          aria-label={t('actions.switchLanguage')}
          className="gap-1.5"
        >
          <Languages aria-hidden="true" />
          <span className="hidden sm:inline">
            {nextLanguage === 'ar' ? t('actions.arabic') : t('actions.english')}
          </span>
        </Button>
      </div>
    </header>
  )
}
