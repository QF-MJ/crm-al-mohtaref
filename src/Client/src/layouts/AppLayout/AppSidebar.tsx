import { NavLink } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { ChevronsLeft, ChevronsRight } from 'lucide-react'
import logo from '@/assets/brand/logo.png'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { cn } from '@/lib/utils'
import { useAccess } from '@/permissions/useAccess'
import { navItems, navSections } from './nav'
import { UserMenu } from './UserMenu'

const LOGO_MARK = '/vertical%20logo%20white.svg'

interface AppSidebarProps {
  collapsed?: boolean
  onToggleCollapsed?: () => void
  onNavigate?: () => void
  className?: string
}

// Ink sidebar shared by the desktop rail and the mobile sheet
export function AppSidebar({
  collapsed = false,
  onToggleCollapsed,
  onNavigate,
  className,
}: AppSidebarProps) {
  const { t, i18n } = useTranslation()
  const access = useAccess()
  const rtl = i18n.dir() === 'rtl'
  const tooltipSide = rtl ? 'left' : 'right'
  const visible = navItems.filter((item) => access.can(item.capability))
  const CollapseIcon = collapsed === rtl ? ChevronsLeft : ChevronsRight

  return (
    <div
      className={cn(
        'flex h-full flex-col bg-sidebar text-sidebar-foreground',
        collapsed ? 'w-[76px]' : 'w-[264px]',
        className,
      )}
    >
      <div
        className={cn(
          'flex h-16 shrink-0 items-center border-b border-sidebar-border',
          collapsed ? 'justify-center px-2' : 'justify-between px-5',
        )}
      >
        {collapsed ? (
          <img src={LOGO_MARK} alt={t('appName')} className="h-7 w-auto" />
        ) : (
          <img
            src={logo}
            alt={t('appName')}
            className="h-8 w-auto [filter:brightness(0)_invert(1)]"
          />
        )}
      </div>

      <nav
        aria-label={t('navigation.main')}
        className="flex-1 space-y-5 overflow-y-auto px-3 py-5 [scrollbar-width:thin]"
      >
        {navSections.map((section) => {
          const items = visible.filter((item) => item.section === section)
          if (items.length === 0) return null
          return (
            <div key={section} className="space-y-1">
              {!collapsed && (
                <p className="px-3 pb-1 text-[11px] font-semibold tracking-wide text-sidebar-muted">
                  {t(`shell.sections.${section}`)}
                </p>
              )}
              {items.map((item) => {
                const Icon = item.icon
                const label = t(item.labelKey)
                const link = (
                  <NavLink
                    to={item.to}
                    end={item.to === '/'}
                    onClick={onNavigate}
                    aria-label={collapsed ? label : undefined}
                    className={({ isActive }) =>
                      cn(
                        'group relative flex h-10 items-center gap-3 rounded-lg text-sm font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-sidebar-primary/60',
                        collapsed ? 'justify-center px-0' : 'px-3',
                        isActive
                          ? 'bg-sidebar-accent text-sidebar-accent-foreground'
                          : 'text-sidebar-foreground/70 hover:bg-sidebar-accent/60 hover:text-sidebar-accent-foreground',
                      )
                    }
                  >
                    {({ isActive }) => (
                      <>
                        <span
                          aria-hidden="true"
                          className={cn(
                            'absolute inset-y-2 start-0 w-[3px] rounded-full bg-sidebar-primary transition-opacity',
                            isActive ? 'opacity-100' : 'opacity-0',
                          )}
                        />
                        <Icon
                          aria-hidden="true"
                          className={cn(
                            'size-[18px] shrink-0',
                            isActive ? 'text-sidebar-primary' : 'opacity-80',
                          )}
                        />
                        {!collapsed && <span className="truncate">{label}</span>}
                      </>
                    )}
                  </NavLink>
                )
                return collapsed ? (
                  <Tooltip key={item.to}>
                    <TooltipTrigger asChild>{link}</TooltipTrigger>
                    <TooltipContent side={tooltipSide}>{label}</TooltipContent>
                  </Tooltip>
                ) : (
                  <div key={item.to}>{link}</div>
                )
              })}
            </div>
          )
        })}
      </nav>

      <div className="space-y-2 border-t border-sidebar-border p-3">
        <UserMenu collapsed={collapsed} />
        {onToggleCollapsed && (
          <button
            type="button"
            onClick={onToggleCollapsed}
            aria-label={collapsed ? t('shell.expand') : t('shell.collapse')}
            title={collapsed ? t('shell.expand') : t('shell.collapse')}
            className={cn(
              'flex h-8 w-full items-center gap-2 rounded-md text-xs text-sidebar-muted transition-colors hover:bg-sidebar-accent/60 hover:text-sidebar-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sidebar-primary/60',
              collapsed ? 'justify-center' : 'px-3',
            )}
          >
            <CollapseIcon aria-hidden="true" className="size-4" />
            {!collapsed && <span>{t('shell.collapse')}</span>}
          </button>
        )}
      </div>
    </div>
  )
}
