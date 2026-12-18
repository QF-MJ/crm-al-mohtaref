import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { ChevronsUpDown, Languages, LogOut, Moon, Sun, UserRound } from 'lucide-react'
import { paths } from '@/app/router/paths'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { useLogout } from '@/features/auth'
import { cn } from '@/lib/utils'
import { useAccess } from '@/permissions/useAccess'
import { useAuthStore } from '@/stores/auth.store'
import { useThemeStore } from '@/stores/theme.store'

export function initials(name?: string | null) {
  const parts = (name ?? '').trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return '؟'
  return parts
    .slice(0, 2)
    .map((part) => part.charAt(0))
    .join('')
}

export function UserMenu({ collapsed = false }: { collapsed?: boolean }) {
  const { t, i18n } = useTranslation()
  const navigate = useNavigate()
  const access = useAccess()
  const user = useAuthStore((state) => state.user)
  const theme = useThemeStore((state) => state.theme)
  const toggleTheme = useThemeStore((state) => state.toggle)
  const { mutate: logout, isPending } = useLogout()
  const [confirmOpen, setConfirmOpen] = useState(false)
  const nextLanguage = i18n.language.startsWith('ar') ? 'en' : 'ar'

  const role = access.isAdmin
    ? t('permissions.admin')
    : access.pairs[0]
      ? `${access.pairs[0].roleName} · ${access.pairs[0].departmentName}`
      : t('permissions.none')

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger
          aria-label={t('shell.userMenu')}
          className={cn(
            'flex w-full items-center gap-3 rounded-lg p-1.5 text-start outline-none transition-colors hover:bg-sidebar-accent/60 focus-visible:ring-2 focus-visible:ring-sidebar-primary/60 data-[state=open]:bg-sidebar-accent',
            collapsed && 'justify-center',
          )}
        >
          <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-gradient-to-br from-[#4fd1c5] to-[#0b6e6e] text-xs font-bold text-white">
            {initials(user?.fullName)}
          </span>
          {!collapsed && (
            <>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-semibold" dir="auto">
                  {user?.fullName || t('account.unknownUser')}
                </span>
                <span className="block truncate text-[11px] text-sidebar-muted" dir="auto">
                  {role}
                </span>
              </span>
              <ChevronsUpDown aria-hidden="true" className="size-4 shrink-0 text-sidebar-muted" />
            </>
          )}
        </DropdownMenuTrigger>
        <DropdownMenuContent side="top" align="start" className="w-60">
          <DropdownMenuLabel className="font-normal">
            <p className="truncate text-sm font-semibold" dir="auto">
              {user?.fullName || t('account.unknownUser')}
            </p>
            <p className="truncate text-xs text-muted-foreground" dir="auto">
              {role}
            </p>
          </DropdownMenuLabel>
          <DropdownMenuSeparator />
          <DropdownMenuItem onSelect={() => navigate(paths.account)}>
            <UserRound aria-hidden="true" />
            {t('nav.account')}
          </DropdownMenuItem>
          <DropdownMenuItem
            onSelect={(event) => {
              event.preventDefault()
              toggleTheme()
            }}
          >
            {theme === 'dark' ? <Sun aria-hidden="true" /> : <Moon aria-hidden="true" />}
            {theme === 'dark' ? t('actions.lightMode') : t('actions.darkMode')}
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={() => void i18n.changeLanguage(nextLanguage)}>
            <Languages aria-hidden="true" />
            {nextLanguage === 'ar' ? t('actions.arabic') : t('actions.english')}
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem variant="destructive" onSelect={() => setConfirmOpen(true)}>
            <LogOut aria-hidden="true" />
            {t('actions.logout')}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <Dialog open={confirmOpen} onOpenChange={(open) => !isPending && setConfirmOpen(open)}>
        <DialogContent showCloseButton={false} className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>{t('logout.title')}</DialogTitle>
            <DialogDescription>{t('logout.message')}</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setConfirmOpen(false)} disabled={isPending}>
              {t('actions.cancel')}
            </Button>
            <Button variant="destructive" onClick={() => logout()} disabled={isPending}>
              {t('logout.confirm')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}
