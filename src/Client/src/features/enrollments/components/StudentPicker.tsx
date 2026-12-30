import { useTranslation } from 'react-i18next'
import { Check } from 'lucide-react'
import type { ContactStudent } from '@/features/clients'
import { cn } from '@/lib/utils'

interface StudentPickerProps {
  students: ContactStudent[]
  value: string
  disabled?: boolean
  onChange: (studentId: string) => void
}

export function StudentPicker({ students, value, disabled, onChange }: StudentPickerProps) {
  const { t } = useTranslation()

  return (
    <fieldset disabled={disabled} className="p-5">
      <legend className="float-start mb-3 w-full text-sm font-semibold text-foreground">
        {t('enrollments.student')}
      </legend>
      <div className="clear-both grid gap-2 sm:grid-cols-2">
        {students.map((student) => {
          const selected = student.id === value
          return (
            <label
              key={student.id}
              className={cn(
                'flex cursor-pointer items-center gap-3 rounded-lg border px-3 py-2.5 transition-colors has-focus-visible:ring-2 has-focus-visible:ring-ring/50',
                selected ? 'border-primary bg-brand-softer' : 'border-border hover:bg-muted',
              )}
            >
              <input
                type="radio"
                name="enrollment-student"
                className="sr-only"
                checked={selected}
                onChange={() => onChange(student.id)}
              />
              <span
                aria-hidden="true"
                className={cn(
                  'grid size-8 shrink-0 place-items-center rounded-full text-sm font-bold',
                  selected ? 'bg-primary text-primary-foreground' : 'bg-muted text-foreground/70',
                )}
              >
                {student.name.trim().charAt(0) || '—'}
              </span>
              <span className="min-w-0 flex-1 truncate text-sm font-medium">
                <bdi>{student.name}</bdi>
              </span>
              {selected && <Check aria-hidden="true" className="size-4 shrink-0 text-primary" />}
            </label>
          )
        })}
      </div>
    </fieldset>
  )
}
