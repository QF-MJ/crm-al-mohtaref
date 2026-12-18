import { Link, NavLink } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { LogOut, Search, X } from 'lucide-react'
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
  onNavigate?: () => void
  onClose?: () => void
  onOpenSearch: () => void
  onLogout: () => void
}

export function AppSidebar({ onNavigate, onClose, onOpenSearch, onLogout }: AppSidebarProps) {
  const { t } = useTranslation()
  const access = useAccess()
  const user = useAuthStore((state) => state.user)
  const visible = navItems.filter((item) => access.can(item.capability))
  const sections = (['main', 'records', 'admin', 'personal'] as const)
    .map((section) => ({ section, items: visible.filter((item) => item.section === section) }))
    .filter((entry) => entry.items.length > 0)
  const role = access.isAdmin
    ? t('permissions.admin')
    : access.pairs.map((pair) => pair.roleName).join('، ')

  return (
    <div className="flex h-full flex-col">
      <div className="flex h-14 shrink-0 items-center justify-between gap-2 px-4">
        <Link
          to={paths.home}
          onClick={onNavigate}
          aria-label={t('appName')}
          className="rounded-md outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <img src={logo} alt="" className="app-logo h-7 w-auto" />
        </Link>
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
          className="flex h-8 w-full items-center gap-2 rounded-md border border-sidebar-border bg-card px-2.5 text-[13px] text-muted-foreground transition-colors hover:border-input hover:text-foreground"
        >
          <Search aria-hidden="true" className="size-4" />
          <span className="flex-1 text-start">{t('shell.search')}</span>
          <kbd className="ws-kbd">Ctrl K</kbd>
        </button>
      </div>

      <nav aria-label={t('navigation.main')} className="flex-1 space-y-4 overflow-y-auto px-3 py-4">
        {sections.map(({ section, items }) => (
          <div key={section} className="space-y-0.5">
            {SECTION_LABELS[section] && (
              <p className="px-2.5 pb-1 text-[11px] font-medium text-muted-foreground">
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
                  className={({ isActive }) =>
                    cn(
                      'flex h-8 items-center gap-2.5 rounded-md px-2.5 text-[13px] transition-colors',
                      isActive
                        ? 'bg-sidebar-active font-semibold text-foreground [&_svg]:text-primary'
                        : 'text-foreground/70 hover:bg-sidebar-active/70 hover:text-foreground',
                    )
                  }
                >
                  <Icon aria-hidden="true" className="size-4 shrink-0" />
                  <span className="truncate">{t(item.labelKey)}</span>
                </NavLink>
              )
            })}
          </div>
        ))}
      </nav>

      <div className="flex items-center gap-2 border-t border-sidebar-border p-3">
        <Link
          to={paths.account}
          onClick={onNavigate}
          className="flex min-w-0 flex-1 items-center gap-2.5 rounded-md p-1 outline-none hover:bg-sidebar-active focus-visible:ring-2 focus-visible:ring-ring"
        >
          <span className="grid size-7 shrink-0 place-items-center rounded-full bg-primary text-xs font-bold text-primary-foreground">
            {user?.fullName?.trim().charAt(0) || '؟'}
          </span>
          <span className="min-w-0">
            <span className="block truncate text-[13px] font-semibold text-foreground" dir="auto">
              {user?.fullName || t('account.unknownUser')}
            </span>
            <span className="block truncate text-[11px] text-muted-foreground" dir="auto">
              {role || t('permissions.none')}
            </span>
          </span>
        </Link>
        <button
          type="button"
          onClick={onLogout}
          aria-label={t('actions.logout')}
          title={t('actions.logout')}
          className="grid size-8 shrink-0 place-items-center rounded-md text-muted-foreground hover:bg-rose-50 hover:text-rose-700"
        >
          <LogOut aria-hidden="true" className="size-4" />
        </button>
      </div>
    </div>
  )
}
