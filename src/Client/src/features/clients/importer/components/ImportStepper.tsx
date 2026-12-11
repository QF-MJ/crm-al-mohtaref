import { Check } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { cn } from '@/lib/utils'

export type ImportStep = 1 | 2 | 3 | 4

const STEPS: Array<{ step: ImportStep; labelKey: string }> = [
  { step: 1, labelKey: 'contacts.import.steps.campaign' },
  { step: 2, labelKey: 'contacts.import.steps.mapping' },
  { step: 3, labelKey: 'contacts.import.steps.import' },
  { step: 4, labelKey: 'contacts.import.steps.done' },
]

export function ImportStepper({ current }: { current: ImportStep }) {
  const { t } = useTranslation()

  return (
    <nav aria-label={t('contacts.import.stepsLabel')}>
      <ol className="relative flex items-start justify-between gap-1 rounded-2xl border border-slate-200 bg-white px-3 py-4 shadow-sm sm:px-6">
        <span
          aria-hidden="true"
          className="absolute inset-x-10 top-8 h-px bg-slate-200 sm:inset-x-16"
        />
        {STEPS.map((item) => {
          const active = item.step === current
          const done = item.step < current
          return (
            <li
              key={item.step}
              aria-current={active ? 'step' : undefined}
              className="relative z-10 flex min-w-0 flex-1 flex-col items-center gap-2 text-center"
            >
              <span
                className={cn(
                  'grid size-8 place-items-center rounded-full border text-sm font-semibold transition-colors sm:size-9',
                  done && 'border-teal-600 bg-teal-600 text-white',
                  active && 'border-teal-700 bg-white text-teal-800 ring-4 ring-teal-50',
                  !done && !active && 'border-slate-200 bg-white text-slate-400',
                )}
              >
                {done ? <Check aria-hidden="true" className="size-4" /> : item.step}
              </span>
              <span
                className={cn(
                  'text-[11px] leading-4 sm:text-xs',
                  active ? 'font-semibold text-slate-800' : 'text-slate-500',
                )}
              >
                {t(item.labelKey)}
              </span>
            </li>
          )
        })}
      </ol>
    </nav>
  )
}
