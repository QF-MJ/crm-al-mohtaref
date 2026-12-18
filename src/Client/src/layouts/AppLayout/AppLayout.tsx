import { useEffect, useState, type MouseEvent } from 'react'
import { ArrowUp } from 'lucide-react'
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
        return
      }
      // "/" jumps to the page's search box, like most web apps
      const target = event.target as HTMLElement
      const typing = target.closest('input, textarea, select, [contenteditable="true"]')
      if (event.key === '/' && !typing && !event.ctrlKey && !event.metaKey) {
        const search = document.querySelector<HTMLInputElement>(
          '#main-content input[type="search"]',
        )
        if (search) {
          event.preventDefault()
          search.focus()
          search.select()
        }
      }
    }
    // Feeds the pointer position to spotlight cards
    const onPointerMove = (event: PointerEvent) => {
      const card = (event.target as HTMLElement).closest<HTMLElement>('.ws-spotlight')
      if (!card) return
      const rect = card.getBoundingClientRect()
      card.style.setProperty('--mx', `${event.clientX - rect.left}px`)
      card.style.setProperty('--my', `${event.clientY - rect.top}px`)
    }
    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('pointermove', onPointerMove, { passive: true })
    return () => {
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('pointermove', onPointerMove)
    }
  }, [])

  const openSearch = () => {
    setNavigationExpanded(false)
    setSearchOpen(true)
  }
  const askLogout = () => {
    setNavigationExpanded(false)
    setConfirmOpen(true)
  }

  // A click anywhere on a table row opens the row's first link
  const openRow = (event: MouseEvent<HTMLElement>) => {
    const target = event.target as HTMLElement
    if (target.closest('a, button, input, label, select, textarea, [role="button"]')) return
    if (window.getSelection()?.toString()) return
    const row = target.closest('.ws-table tbody tr')
    row?.querySelector<HTMLAnchorElement>('a[href]')?.click()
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
        <main
          id="main-content"
          onClick={openRow}
          className="min-w-0 flex-1 px-4 py-5 sm:px-6 lg:px-8 lg:py-6"
        >
          <div
            key={pageAnimationKey}
            className="ws-main ui-page-enter mx-auto min-w-0 max-w-[1400px]"
          >
            <Outlet />
          </div>
        </main>
      </div>

      <CommandMenu open={searchOpen} onOpenChange={setSearchOpen} />
      <BackToTop />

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

function BackToTop() {
  const { t } = useTranslation()
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    const onScroll = () => setVisible(window.scrollY > 600)
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  if (!visible) return null
  return (
    <button
      type="button"
      onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
      aria-label={t('shell.backToTop')}
      title={t('shell.backToTop')}
      className="ws-pop-in fixed bottom-5 end-5 z-30 grid size-10 place-items-center rounded-full border border-brand-accent/40 bg-card text-primary shadow-lg shadow-slate-900/10 transition-colors hover:bg-brand-soft"
    >
      <ArrowUp aria-hidden="true" className="size-4" />
    </button>
  )
}
