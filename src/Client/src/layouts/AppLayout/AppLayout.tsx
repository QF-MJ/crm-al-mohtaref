import { useEffect, useState } from 'react'
import { Outlet, ScrollRestoration, useLocation } from 'react-router-dom'
import { useIsFetching } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { Button } from '@/components/ui/button'
import { useLogout } from '@/features/auth'
import { AppHeader } from './AppHeader'
import { AppSidebar } from './AppSidebar'
import { CommandMenu } from './CommandMenu'

const COLLAPSED_KEY = 'crm:sidebar-collapsed'

export function AppLayout() {
  const { t } = useTranslation()
  const location = useLocation()
  const { mutate: logout, isPending } = useLogout()
  const [navigationExpanded, setNavigationExpanded] = useState(false)
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [searchOpen, setSearchOpen] = useState(false)
  const [collapsed, setCollapsed] = useState(() => localStorage.getItem(COLLAPSED_KEY) === '1')
  const fetching = useIsFetching() > 0

  const toggleCollapsed = () =>
    setCollapsed((current) => {
      localStorage.setItem(COLLAPSED_KEY, current ? '0' : '1')
      return !current
    })

  // لا نعيد تشغيل انتقال الصفحة عند تبديل studentId داخل ملف ولي الأمر نفسه.
  const pageAnimationKey = location.pathname.replace(
    /\/clients\/students\/[^/]+$/,
    '/clients/students/:studentId',
  )

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        setSearchOpen((open) => !open)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  const openSearch = () => {
    setNavigationExpanded(false)
    setSearchOpen(true)
  }
  const askLogout = () => {
    setNavigationExpanded(false)
    setConfirmOpen(true)
  }

  return (
    <div className="flex min-h-screen bg-background text-foreground">
      {fetching && <div aria-hidden="true" className="ws-progress" />}
      <ScrollRestoration />

      <aside
        id="app-navigation"
        data-collapsed={collapsed}
        className={`ws-sidebar sticky top-0 hidden h-screen shrink-0 overflow-hidden border-e border-sidebar-border bg-sidebar lg:block ${
          collapsed ? 'w-[3.75rem]' : 'w-60'
        }`}
      >
        <AppSidebar
          collapsed={collapsed}
          onToggleCollapsed={toggleCollapsed}
          onOpenSearch={openSearch}
          onLogout={askLogout}
        />
      </aside>

      {navigationExpanded && (
        <div className="fixed inset-0 z-40 lg:hidden" role="presentation">
          <div
            className="ui-overlay-enter absolute inset-0 bg-slate-900/25"
            onClick={() => setNavigationExpanded(false)}
          />
          <aside
            aria-label={t('navigation.main')}
            className="ws-drawer absolute inset-y-0 start-0 w-72 max-w-[85vw] border-e border-sidebar-border bg-sidebar shadow-xl shadow-slate-900/10"
          >
            <AppSidebar
              onNavigate={() => setNavigationExpanded(false)}
              onClose={() => setNavigationExpanded(false)}
              onOpenSearch={openSearch}
              onLogout={askLogout}
            />
          </aside>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <AppHeader
          navigationExpanded={navigationExpanded}
          onToggleNavigation={() => setNavigationExpanded((expanded) => !expanded)}
        />
        <main id="main-content" className="min-w-0 flex-1 px-4 py-5 sm:px-6 lg:px-8 lg:py-6">
          <div
            key={pageAnimationKey}
            className="ws-main ui-page-enter mx-auto min-w-0 max-w-[1400px]"
          >
            <Outlet />
          </div>
        </main>
      </div>

      <CommandMenu open={searchOpen} onOpenChange={setSearchOpen} />

      {confirmOpen ? (
        <div
          className="ui-overlay-enter fixed inset-0 z-50 grid place-items-center bg-slate-900/25 p-4"
          role="presentation"
          onClick={() => {
            if (!isPending) setConfirmOpen(false)
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="logout-title"
            aria-describedby="logout-message"
            className="ui-panel-enter w-full max-w-sm rounded-xl border border-border bg-card shadow-sm p-5 shadow-xl shadow-slate-900/10"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 id="logout-title" className="text-base font-semibold">
              {t('logout.title')}
            </h2>
            <p id="logout-message" className="mt-2 text-sm text-muted-foreground">
              {t('logout.message')}
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setConfirmOpen(false)}
                disabled={isPending}
              >
                {t('actions.cancel')}
              </Button>
              <Button
                type="button"
                variant="destructive"
                onClick={() => logout()}
                disabled={isPending}
              >
                {t('logout.confirm')}
              </Button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  )
}
