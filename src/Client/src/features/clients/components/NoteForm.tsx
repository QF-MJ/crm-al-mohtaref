import { useId } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useTranslation } from 'react-i18next'
import { StickyNote } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { NOTE_DEFAULTS, NOTE_MAX_LENGTH, noteSchema, type NoteFormValues } from '../schemas/note.schema'

interface NoteFormProps {
  contactName: string
  /** عند التعديل: النص والمصدر الحاليان */
  initialValues?: NoteFormValues
  title?: string
  isPending: boolean
  errorMessage?: string
  onSubmit: (values: NoteFormValues) => void
  onCancel: () => void
}

export function NoteForm({
  contactName,
  initialValues,
  title,
  isPending,
  errorMessage,
  onSubmit,
  onCancel,
}: NoteFormProps) {
  const { t } = useTranslation()
  const fieldId = useId()
  const hintId = `${fieldId}-hint`
  const errorId = `${fieldId}-error`

  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<NoteFormValues>({
    resolver: zodResolver(noteSchema),
    defaultValues: initialValues ?? NOTE_DEFAULTS,
    mode: 'onSubmit',
  })

  const fieldError = errors.text?.message

  return (
    <form
      noValidate
      onSubmit={handleSubmit(onSubmit)}
      className="space-y-3 rounded-xl border border-teal-100 bg-teal-50/40 p-4"
    >
      <div className="flex items-center gap-2">
        <StickyNote aria-hidden="true" className="size-4 shrink-0 text-teal-700" />
        <h3 className="font-semibold text-slate-900">
          {title ?? t('contacts.noteFormTitle', { name: contactName })}
        </h3>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor={fieldId}>{t('contacts.noteLabel')}</Label>
        <Controller
          name="text"
          control={control}
          render={({ field }) => (
            <>
              <Textarea
                id={fieldId}
                rows={4}
                dir="auto"
                maxLength={NOTE_MAX_LENGTH}
                placeholder={t('contacts.notePlaceholder')}
                aria-invalid={Boolean(fieldError)}
                aria-describedby={[hintId, fieldError ? errorId : null].filter(Boolean).join(' ')}
                {...field}
              />
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p id={hintId} className="text-xs leading-5 text-slate-500">
                  {t('contacts.noteHint', { max: NOTE_MAX_LENGTH })}
                </p>
                <span dir="ltr" className="shrink-0 text-xs tabular-nums text-slate-400">
                  {t('contacts.noteCharacters', {
                    count: field.value?.length ?? 0,
                    max: NOTE_MAX_LENGTH,
                  })}
                </span>
              </div>
            </>
          )}
        />
        {fieldError && (
          <p id={errorId} role="alert" className="text-sm text-destructive">
            {t(fieldError)}
          </p>
        )}
      </div>

      <fieldset className="space-y-1.5">
        <legend className="text-sm font-medium">{t('contacts.noteSource.label')}</legend>
        <Controller
          name="source"
          control={control}
          render={({ field }) => (
            <div className="flex flex-wrap gap-2">
              {(['User', 'Contact'] as const).map((value) => (
                <label
                  key={value}
                  className="flex cursor-pointer items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm"
                >
                  <input
                    type="radio"
                    name={`${fieldId}-source`}
                    value={value}
                    checked={field.value === value}
                    onChange={() => field.onChange(value)}
                    className="accent-teal-700"
                  />
                  {t(`contacts.noteSource.${value}`)}
                </label>
              ))}
            </div>
          )}
        />
      </fieldset>

      {errorMessage && (
        <p role="alert" className="text-sm text-destructive">
          {errorMessage}
        </p>
      )}

      <div className="flex flex-wrap gap-2">
        <Button type="submit" size="sm" disabled={isPending}>
          {isPending ? t('contacts.noteSaving') : t('contacts.noteSave')}
        </Button>
        <Button type="button" variant="outline" size="sm" onClick={onCancel} disabled={isPending}>
          {t('actions.cancel')}
        </Button>
      </div>
    </form>
  )
}
