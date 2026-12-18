import { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Languages, ListPlus, Megaphone, Moon, Sun, Upload, UserPlus } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { paths } from '@/app/router/paths'
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from '@/components/ui/command'
import type { Capability } from '@/permissions/access'
import { useAccess } from '@/permissions/useAccess'
import { useThemeStore } from '@/stores/theme.store'
import { navItems } from './nav'

interface QuickAction {
  labelKey: string
  to: string
  capability: Capability
  icon: LucideIcon
}

const ACTIONS: QuickAction[] = [
  { labelKey: 'shell.newTask', to: paths.taskNew, capability: 'tasks.create', icon: ListPlus },
  {
    labelKey: 'shell.importContacts',
    to: paths.clientsImport,
    capability: 'contacts.import',
    icon: Upload,
  },
  {
    labelKey: 'shell.newCampaign',
    to: paths.campaignsNew,
    capability: 'campaigns.create',
    icon: Megaphone,
  },
  { labelKey: 'shell.newUser', to: paths.usersNew, capability: 'users.create', icon: UserPlus },
]

interface CommandMenuProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

// Global Ctrl/Cmd+K palette for pages and quick actions
export function CommandMenu({ open, onOpenChange }: CommandMenuProps) {
  const { t, i18n } = useTranslation()
  const navigate = useNavigate()
  const access = useAccess()
  const theme = useThemeStore((state) => state.theme)
  const toggleTheme = useThemeStore((state) => state.toggle)
  const nextLanguage = i18n.language.startsWith('ar') ? 'en' : 'ar'

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key.toLowerCase() === 'k' && (event.metaKey || event.ctrlKey)) {
        event.preventDefault()
        onOpenChange(!open)
      }
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [open, onOpenChange])

  const run = (fn: () => void) => {
    onOpenChange(false)
    fn()
  }

  const pages = navItems.filter((item) => access.can(item.capability))
  const actions = ACTIONS.filter((action) => access.can(action.capability))

  return (
    <CommandDialog
      open={open}
      onOpenChange={onOpenChange}
      title={t('shell.search')}
      description={t('shell.commandPlaceholder')}
    >
      <CommandInput placeholder={t('shell.commandPlaceholder')} />
      <CommandList>
        <CommandEmpty>{t('shell.noResults')}</CommandEmpty>
        <CommandGroup heading={t('shell.groupNavigate')}>
          {pages.map((item) => {
            const Icon = item.icon
            return (
              <CommandItem key={item.to} onSelect={() => run(() => navigate(item.to))}>
                <Icon aria-hidden="true" />
                {t(item.labelKey)}
              </CommandItem>
            )
          })}
        </CommandGroup>
        {actions.length > 0 && (
          <>
            <CommandSeparator />
            <CommandGroup heading={t('shell.groupActions')}>
              {actions.map((action) => {
                const Icon = action.icon
                return (
                  <CommandItem key={action.to} onSelect={() => run(() => navigate(action.to))}>
                    <Icon aria-hidden="true" />
                    {t(action.labelKey)}
                  </CommandItem>
                )
              })}
            </CommandGroup>
          </>
        )}
        <CommandSeparator />
        <CommandGroup heading={t('shell.groupPreferences')}>
          <CommandItem onSelect={() => run(toggleTheme)}>
            {theme === 'dark' ? <Sun aria-hidden="true" /> : <Moon aria-hidden="true" />}
            {theme === 'dark' ? t('actions.lightMode') : t('actions.darkMode')}
          </CommandItem>
          <CommandItem onSelect={() => run(() => void i18n.changeLanguage(nextLanguage))}>
            <Languages aria-hidden="true" />
            {nextLanguage === 'ar' ? t('actions.arabic') : t('actions.english')}
          </CommandItem>
        </CommandGroup>
      </CommandList>
    </CommandDialog>
  )
}
