import { useState } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Sheet, SheetContent, SheetTitle } from '@/components/ui/sheet'
import { AppHeader } from './AppHeader'
import { AppSidebar } from './AppSidebar'
import { CommandMenu } from './CommandMenu'

const COLLAPSED_KEY = 'crm-sidebar-collapsed'

export function AppLayout() {
  const { t, i18n } = useTranslation()
  const location = useLocation()
  const [mobileOpen, setMobileOpen] = useState(false)
  const [commandOpen, setCommandOpen] = useState(false)
  const [collapsed, setCollapsed] = useState(() => localStorage.getItem(COLLAPSED_KEY) === '1')

  const toggleCollapsed = () => {
    setCollapsed((value) => {
      localStorage.setItem(COLLAPSED_KEY, value ? '0' : '1')
      return !value
    })
  }

  // Switching students inside one parent profile should not replay the page transition
  const pageAnimationKey = location.pathname.replace(
    /\/clients\/students\/[^/]+$/,
    '/clients/students/:studentId',
  )

  return (
    <div className="flex min-h-screen bg-background text-foreground">
      <aside
        id="app-navigation"
        className="sticky top-0 hidden h-screen shrink-0 transition-[width] duration-200 lg:block"
      >
        <AppSidebar collapsed={collapsed} onToggleCollapsed={toggleCollapsed} />
      </aside>

      <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
        <SheetContent
          side={i18n.dir() === 'rtl' ? 'right' : 'left'}
          showCloseButton={false}
          className="w-auto max-w-none border-0 p-0 sm:max-w-none"
        >
          <SheetTitle className="sr-only">{t('navigation.main')}</SheetTitle>
          <AppSidebar onNavigate={() => setMobileOpen(false)} />
        </SheetContent>
      </Sheet>

      <div className="flex min-w-0 flex-1 flex-col">
        <AppHeader
          onOpenNavigation={() => setMobileOpen(true)}
          onOpenCommand={() => setCommandOpen(true)}
        />
        <main id="main-content" className="min-w-0 flex-1 px-4 py-6 sm:px-6 xl:px-10 xl:py-8">
          <div key={pageAnimationKey} className="ui-page-enter mx-auto min-w-0 max-w-[1400px]">
            <Outlet />
          </div>
        </main>
      </div>

      <CommandMenu open={commandOpen} onOpenChange={setCommandOpen} />
    </div>
  )
}
