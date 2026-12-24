import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react'
import { createPortal } from 'react-dom'
import { useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { CornerDownLeft, Plus, Search, type LucideIcon } from 'lucide-react'
import { paths } from '@/app/router/paths'
import type { Capability } from '@/permissions/access'
import { useAccess } from '@/permissions/useAccess'
import { cn } from '@/lib/utils'
import { navItems } from './nav'

interface CommandItem {
  id: string
  group: 'pages' | 'quickActions'
  label: string
  icon: LucideIcon
  to: string
}

const QUICK_ACTIONS: { key: string; to: string; capability: Capability }[] = [
  { key: 'shell.newTask', to: paths.taskNew, capability: 'tasks.create' },
  { key: 'shell.newIssue', to: paths.issuesNew, capability: 'issues.create' },
  { key: 'shell.newCampaign', to: paths.campaignsNew, capability: 'campaigns.create' },
  { key: 'shell.newUser', to: paths.usersNew, capability: 'users.create' },
  { key: 'shell.importClients', to: paths.clientsImport, capability: 'contacts.import' },
]

interface CommandMenuProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function CommandMenu({ open, onOpenChange }: CommandMenuProps) {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const access = useAccess()
  const inputRef = useRef<HTMLInputElement>(null)
  const [query, setQuery] = useState('')
  const [active, setActive] = useState(0)

  const items = useMemo<CommandItem[]>(() => {
    const pages = navItems
      .filter((item) => access.can(item.capability))
      .map((item) => ({
        id: item.to,
        group: 'pages' as const,
        label: t(item.labelKey),
        icon: item.icon,
        to: item.to,
      }))
    const actions = QUICK_ACTIONS.filter((action) => access.can(action.capability)).map(
      (action) => ({
        id: action.to,
        group: 'quickActions' as const,
        label: t(action.key),
        icon: Plus,
        to: action.to,
      }),
    )
    const all = [...pages, ...actions]
    const needle = query.trim().toLocaleLowerCase()
    return needle ? all.filter((item) => item.label.toLocaleLowerCase().includes(needle)) : all
  }, [access, query, t])

  // Start fresh each time the menu opens
  const [wasOpen, setWasOpen] = useState(open)
  if (wasOpen !== open) {
    setWasOpen(open)
    if (open) {
      setQuery('')
      setActive(0)
    }
  }

  useEffect(() => {
    if (!open) return
    const frame = requestAnimationFrame(() => inputRef.current?.focus())
    return () => cancelAnimationFrame(frame)
  }, [open])

  if (!open) return null

  const run = (item: CommandItem | undefined) => {
    if (!item) return
    onOpenChange(false)
    void navigate(item.to, { viewTransition: true })
  }

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'Escape') {
      event.preventDefault()
      onOpenChange(false)
    } else if (event.key === 'ArrowDown') {
      event.preventDefault()
      setActive((index) => (items.length ? (index + 1) % items.length : 0))
    } else if (event.key === 'ArrowUp') {
      event.preventDefault()
      setActive((index) => (items.length ? (index - 1 + items.length) % items.length : 0))
    } else if (event.key === 'Enter') {
      event.preventDefault()
      run(items[active])
    }
  }

  const groups = (['pages', 'quickActions'] as const)
    .map((group) => ({ group, entries: items.filter((item) => item.group === group) }))
    .filter((entry) => entry.entries.length > 0)

  return createPortal(
    <div
      className="ui-overlay-enter fixed inset-0 z-50 flex items-start justify-center bg-slate-900/20 px-4 pt-[14vh]"
      role="presentation"
      onMouseDown={() => onOpenChange(false)}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={t('shell.search')}
        className="ui-panel-enter w-full max-w-lg overflow-hidden rounded-xl border border-border bg-card shadow-lg shadow-slate-900/8"
        onMouseDown={(event) => event.stopPropagation()}
        onKeyDown={onKeyDown}
      >
        <div className="flex items-center gap-2 border-b border-border px-3">
          <Search aria-hidden="true" className="size-4 text-muted-foreground" />
          <input
            ref={inputRef}
            value={query}
            onChange={(event) => {
              setQuery(event.target.value)
              setActive(0)
            }}
            placeholder={t('shell.searchPlaceholder')}
            aria-label={t('shell.searchPlaceholder')}
            role="combobox"
            aria-expanded="true"
            aria-controls="command-menu-list"
            className="h-11 flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground"
          />
          <kbd className="ws-kbd">Esc</kbd>
        </div>

        <div id="command-menu-list" role="listbox" className="max-h-80 overflow-y-auto p-1.5">
          {items.length === 0 ? (
            <p className="px-3 py-6 text-center text-sm text-muted-foreground">
              {t('shell.noResults')}
            </p>
          ) : (
            groups.map(({ group, entries }) => (
              <div key={group} role="group" aria-label={t(`shell.${group}`)} className="py-1">
                <p className="px-2.5 pb-1 pt-1.5 text-xs font-medium text-muted-foreground">
                  {t(`shell.${group}`)}
                </p>
                {entries.map((item) => {
                  const index = items.indexOf(item)
                  const Icon = item.icon
                  return (
                    <button
                      key={`${item.group}:${item.id}`}
                      type="button"
                      role="option"
                      aria-selected={index === active}
                      onMouseEnter={() => setActive(index)}
                      onClick={() => run(item)}
                      className={cn(
                        'flex h-9 w-full items-center gap-2.5 rounded-md px-2.5 text-start text-sm text-foreground/85',
                        index === active && 'bg-muted text-foreground',
                      )}
                    >
                      <Icon aria-hidden="true" className="size-4 text-muted-foreground" />
                      <span className="flex-1 truncate">{item.label}</span>
                      {index === active && (
                        <CornerDownLeft
                          aria-hidden="true"
                          className="size-3.5 text-muted-foreground"
                        />
                      )}
                    </button>
                  )
                })}
              </div>
            ))
          )}
        </div>
      </div>
    </div>,
    document.body,
  )
}
