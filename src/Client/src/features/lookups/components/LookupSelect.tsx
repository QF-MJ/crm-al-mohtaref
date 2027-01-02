import {
  forwardRef,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ComponentPropsWithoutRef,
} from 'react'
import { createPortal } from 'react-dom'
import { ChevronDown } from 'lucide-react'
import { cn } from '@/lib/utils'
import type { LookupOptions } from '../api/lookups.queries'
import type { LookupItem } from '../types'
import { LookupOptionList } from './LookupOptionList'

interface LookupSelectProps extends Omit<
  ComponentPropsWithoutRef<'button'>,
  'children' | 'onChange' | 'value'
> {
  options: LookupOptions
  value: string
  onValueChange: (value: string) => void
  placeholder: string
  pinned?: LookupItem[]
}

const GAP = 6
const MARGIN = 8

// Form select for a paged lookup, with server search inside the menu.
export const LookupSelect = forwardRef<HTMLButtonElement, LookupSelectProps>(function LookupSelect(
  { options, value, onValueChange, placeholder, pinned, className, disabled, ...buttonProps },
  forwardedRef,
) {
  const [open, setOpen] = useState(false)
  const triggerRef = useRef<HTMLButtonElement | null>(null)
  const panelRef = useRef<HTMLDivElement>(null)
  const label = pinned?.find((item) => item.id === value)?.name ?? options.nameOf(value)

  const setTriggerRef = (element: HTMLButtonElement | null) => {
    triggerRef.current = element
    if (typeof forwardedRef === 'function') forwardedRef(element)
    else if (forwardedRef) forwardedRef.current = element
  }

  const close = (refocus = false) => {
    setOpen(false)
    options.onQueryChange('')
    if (refocus) triggerRef.current?.focus()
  }
  const closeRef = useRef(close)
  useEffect(() => {
    closeRef.current = close
  })

  // The panel is portaled so cards with hidden overflow do not clip it
  useLayoutEffect(() => {
    const panel = panelRef.current
    if (!open || !panel) return
    const place = () => {
      const trigger = triggerRef.current?.getBoundingClientRect()
      if (!trigger) return
      const width = Math.min(trigger.width, window.innerWidth - MARGIN * 2)
      const below = window.innerHeight - trigger.bottom - GAP - MARGIN
      const above = trigger.top - GAP - MARGIN
      const height = panel.offsetHeight
      panel.style.width = `${width}px`
      panel.style.left = `${Math.max(MARGIN, Math.min(trigger.left, window.innerWidth - width - MARGIN))}px`
      panel.style.top =
        height > below && above > below
          ? `${Math.max(MARGIN, trigger.top - GAP - height)}px`
          : `${trigger.bottom + GAP}px`
    }
    place()
    const observer = new ResizeObserver(place)
    observer.observe(panel)
    window.addEventListener('resize', place)
    window.addEventListener('scroll', place, true)
    return () => {
      observer.disconnect()
      window.removeEventListener('resize', place)
      window.removeEventListener('scroll', place, true)
    }
  }, [open])

  useEffect(() => {
    if (!open) return
    const isInside = (target: EventTarget | null) =>
      target instanceof Node &&
      (triggerRef.current?.contains(target) || panelRef.current?.contains(target))
    const onPointerDown = (event: PointerEvent) => {
      if (!isInside(event.target)) closeRef.current()
    }
    const onFocusIn = (event: FocusEvent) => {
      if (!isInside(event.target)) closeRef.current()
    }
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') closeRef.current(true)
    }
    document.addEventListener('pointerdown', onPointerDown)
    document.addEventListener('focusin', onFocusIn)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('pointerdown', onPointerDown)
      document.removeEventListener('focusin', onFocusIn)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [open])

  return (
    <>
      <button
        {...buttonProps}
        ref={setTriggerRef}
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        disabled={disabled}
        onClick={() => (open ? close() : setOpen(true))}
        onKeyDown={(event) => {
          if (!open && (event.key === 'ArrowDown' || event.key === 'ArrowUp')) {
            event.preventDefault()
            setOpen(true)
          }
        }}
        className={cn(
          'flex h-9 w-full items-center justify-between gap-3 rounded-md border border-slate-200 bg-white px-3 text-start text-sm text-slate-700 outline-none transition-[border-color,box-shadow] duration-150 hover:border-teal-300 focus-visible:border-teal-600 focus-visible:ring-2 focus-visible:ring-teal-600/20 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-400',
          className,
        )}
      >
        <span className={cn('truncate', !label && 'text-muted-foreground')} dir="auto">
          {label ?? placeholder}
        </span>
        <ChevronDown
          aria-hidden="true"
          className={cn(
            'size-4 shrink-0 text-slate-400 transition-transform',
            open && 'rotate-180',
          )}
        />
      </button>
      {open &&
        createPortal(
          <div
            ref={panelRef}
            dir={document.documentElement.dir || undefined}
            className="fixed z-50 overflow-hidden rounded-lg border border-border bg-card shadow-md shadow-slate-900/10"
          >
            <LookupOptionList
              options={options}
              values={[value]}
              pinned={pinned}
              onSelect={(item) => {
                onValueChange(item.id)
                close(true)
              }}
            />
          </div>,
          document.body,
        )}
    </>
  )
})
