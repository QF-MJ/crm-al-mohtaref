import { useLayoutEffect, useRef } from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { ChevronsRight, LogOut, Search, X } from 'lucide-react'
import logo from '@/assets/brand/logo.png'
import { paths } from '@/app/router/paths'
import { cn } from '@/lib/utils'
import { useAccess } from '@/permissions/useAccess'
import { useAuthStore } from '@/stores/auth.store'
import { navItems, type NavSection } from './nav'

const SECTION_LABELS: Partial<Record<NavSection, string>> = {
  records: 'shell.records',
  admin: 'shell.admin',
}

interface AppSidebarProps {
  collapsed?: boolean
  onToggleCollapsed?: () => void
  onNavigate?: () => void
  onClose?: () => void
  onOpenSearch: () => void
  onLogout: () => void
}

export function AppSidebar({
  collapsed = false,
  onToggleCollapsed,
  onNavigate,
  onClose,
  onOpenSearch,
  onLogout,
}: AppSidebarProps) {
  const { t } = useTranslation()
  const location = useLocation()
  const navRef = useRef<HTMLElement>(null)
  const indicatorRef = useRef<HTMLSpanElement>(null)
  const placedRef = useRef(false)
  const access = useAccess()
  const user = useAuthStore((state) => state.user)
  const visible = navItems.filter((item) => access.can(item.capability))
  const sections = (['main', 'records', 'admin', 'personal'] as const)
    .map((section) => ({ section, items: visible.filter((item) => item.section === section) }))
    .filter((entry) => entry.items.length > 0)
  const role = access.isAdmin
    ? t('permissions.admin')
    : access.pairs.map((pair) => pair.roleName).join('، ')

  // Slide the active pill to the current link (no state, no extra render)
  useLayoutEffect(() => {
    const indicator = indicatorRef.current
    const active = navRef.current?.querySelector<HTMLElement>('a[aria-current="page"]')
    if (!indicator) return
    if (!active) {
      indicator.style.opacity = '0'
      return
    }
    if (!placedRef.current) indicator.style.transition = 'none'
    indicator.style.transform = `translateY(${active.offsetTop}px)`
    indicator.style.height = `${active.offsetHeight}px`
    indicator.style.opacity = '1'
    if (!placedRef.current) {
      void indicator.offsetHeight
      indicator.style.transition = ''
      placedRef.current = true
    }
  }, [location.pathname, visible.length])

  return (
    <div className="flex h-full flex-col">
      <div
        className={cn(
          'flex h-14 shrink-0 items-center gap-2',
          collapsed ? 'justify-center px-2' : 'justify-between px-4',
        )}
      >
        {!collapsed && (
          <Link
            to={paths.home}
            onClick={onNavigate}
            aria-label={t('appName')}
            className="rounded-md outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <img src={logo} alt="" className="app-logo h-7 w-auto" />
          </Link>
        )}
        {onToggleCollapsed && (
          <button
            type="button"
            onClick={onToggleCollapsed}
            aria-label={collapsed ? t('shell.expandSidebar') : t('shell.collapseSidebar')}
            title={collapsed ? t('shell.expandSidebar') : t('shell.collapseSidebar')}
            aria-expanded={!collapsed}
            className="grid size-7 place-items-center rounded-md text-muted-foreground transition-colors hover:bg-sidebar-active hover:text-foreground"
          >
            <ChevronsRight
              aria-hidden="true"
              className={cn(
                'size-4 transition-transform duration-200',
                collapsed ? 'ltr:rotate-0 rtl:rotate-180' : 'ltr:rotate-180 rtl:rotate-0',
              )}
            />
          </button>
        )}
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label={t('actions.closeNavigation')}
            className="grid size-8 place-items-center rounded-md text-muted-foreground hover:bg-sidebar-active hover:text-foreground"
          >
            <X aria-hidden="true" className="size-4" />
          </button>
        )}
      </div>

      <div className="px-3">
        <button
          type="button"
          onClick={onOpenSearch}
          title={collapsed ? t('shell.search') : undefined}
          aria-label={t('shell.search')}
          className="flex h-9 w-full items-center gap-2 overflow-hidden whitespace-nowrap rounded-lg border border-sidebar-border bg-card px-2.5 text-sm text-muted-foreground transition-colors hover:border-input hover:text-foreground"
        >
          <Search aria-hidden="true" className="size-4 shrink-0" />
          <span data-label className="flex-1 text-start">
            {t('shell.search')}
          </span>
          <kbd data-label className="ws-kbd">
            Ctrl K
          </kbd>
        </button>
      </div>

      <nav
        ref={navRef}
        aria-label={t('navigation.main')}
        className="relative flex-1 space-y-5 overflow-y-auto overflow-x-hidden px-3 py-4"
      >
        <span ref={indicatorRef} aria-hidden="true" className="ws-nav-indicator top-0" />
        {sections.map(({ section, items }) => (
          <div key={section} className="space-y-1">
            {SECTION_LABELS[section] && (
              <p
                data-label
                className="whitespace-nowrap px-2.5 pb-1 text-[0.7rem] font-semibold text-muted-foreground/80"
              >
                {t(SECTION_LABELS[section])}
              </p>
            )}
            {items.map((item) => {
              const Icon = item.icon
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.to === '/'}
                  onClick={onNavigate}
                  viewTransition
                  title={collapsed ? t(item.labelKey) : undefined}
                  className={({ isActive }) =>
                    cn(
                      'ws-nav-item relative flex h-9 items-center gap-2.5 whitespace-nowrap rounded-md px-2.5 text-sm',
                      isActive
                        ? 'font-semibold text-foreground [&_svg]:text-primary'
                        : 'text-foreground/70 hover:bg-sidebar-active/60 hover:text-foreground',
                    )
                  }
                >
                  <Icon aria-hidden="true" className="size-4 shrink-0" />
                  <span data-label className="truncate">
                    {t(item.labelKey)}
                  </span>
                </NavLink>
              )
            })}
          </div>
        ))}
      </nav>

      <div className="m-3 mt-0 flex items-center gap-2 overflow-hidden rounded-lg border border-sidebar-border bg-card p-1.5 shadow-xs">
        <Link
          to={paths.account}
          onClick={onNavigate}
          viewTransition
          title={collapsed ? user?.fullName : undefined}
          className="flex min-w-0 flex-1 items-center gap-2.5 rounded-md p-1 outline-none hover:bg-sidebar-active focus-visible:ring-2 focus-visible:ring-ring"
        >
          <span className="grid size-7 shrink-0 place-items-center rounded-full bg-primary text-xs font-bold text-primary-foreground">
            {user?.fullName?.trim().charAt(0) || '؟'}
          </span>
          <span data-label className="min-w-0">
            <span className="block truncate text-sm font-semibold text-foreground" dir="auto">
              {user?.fullName || t('account.unknownUser')}
            </span>
            <span className="block truncate text-xs text-muted-foreground" dir="auto">
              {role || t('permissions.none')}
            </span>
          </span>
        </Link>
        <button
          type="button"
          onClick={onLogout}
          aria-label={t('actions.logout')}
          title={t('actions.logout')}
          data-label
          className="grid size-8 shrink-0 place-items-center rounded-md text-muted-foreground hover:bg-rose-50 hover:text-rose-700"
        >
          <LogOut aria-hidden="true" className="size-4" />
        </button>
      </div>
    </div>
  )
}
