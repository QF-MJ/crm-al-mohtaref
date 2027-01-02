import { useEffect, useState, type ReactNode } from 'react'
import { Controller, useFieldArray, useForm, useWatch } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { AlertCircle, Plus, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select } from '@/components/ui/select'
import { describeApiError, toApiError } from '@/api/errors'
import type { LookupField } from '@/features/lookups'
import { useUpdateQuestion } from '../api/sheets.queries'
import {
  BOOLEAN_MAX_OPTIONS,
  EDITABLE_TARGETS,
  fieldsHaveTargets,
  fieldTarget,
  needsField,
  needsOptions,
  needsTarget,
  OPTION_TEXT_MAX,
} from '../lib/questionRules'
import {
  formValuesToRequest,
  questionFormSchema,
  questionToFormValues,
  type QuestionFormValues,
} from '../schemas/question.schema'
import { QUESTION_TYPES, type SheetQuestion } from '../types'
import { TagPicker } from './TagPicker'

/**
 * إعداد سؤال واحد (عمود في الشيت): نوعه، ولمن يعود (الطالب/ولي الأمر)،
 * والحقل الذي تُحفظ فيه الإجابة النصية، أو الخيارات ووسومها.
 * الفورم يعرض فقط ما يسمح به النوع المختار، ويرسل الباقي null (UpdateQuestionCommandValidator).
 */
export function QuestionEditor({
  sheetId,
  question,
  fields,
  onClose,
}: {
  sheetId: string
  question: SheetQuestion
  fields: LookupField[]
  onClose: () => void
}) {
  const { t } = useTranslation()
  const [errorMessage, setErrorMessage] = useState('')
  const mutation = useUpdateQuestion(sheetId)
  const knownTags = question.options?.flatMap((option) => option.tags)
  const {
    control,
    register,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitted },
  } = useForm<QuestionFormValues>({
    resolver: zodResolver(questionFormSchema),
    defaultValues: questionToFormValues(question),
  })
  const { fields: optionRows, append, remove } = useFieldArray({ control, name: 'options' })
  const type = useWatch({ control, name: 'type' })
  const fieldId = useWatch({ control, name: 'fieldId' })
  const maxOptions = type === 'Boolean' ? BOOLEAN_MAX_OPTIONS : Infinity

  const targetFromField = needsField(type) && fieldsHaveTargets(fields)
  const derivedTarget = fieldTarget(fields.find((item) => String(item.id) === fieldId))
  const fieldOptions = fieldsHaveTargets(fields)
    ? fields.filter((item) => fieldTarget(item))
    : fields
  const targetOptions =
    targetFromField && derivedTarget === 'None' ? [...EDITABLE_TARGETS, 'None' as const] : EDITABLE_TARGETS

  useEffect(() => {
    if (targetFromField) {
      setValue('target', derivedTarget ?? '', { shouldValidate: isSubmitted })
    }
  }, [targetFromField, derivedTarget, isSubmitted, setValue])

  const submit = (values: QuestionFormValues) => {
    setErrorMessage('')
    mutation.mutate(
      { questionId: question.id, body: formValuesToRequest(values) },
      {
        onSuccess: () => {
          toast.success(t('sheets.questionSaved'))
          onClose()
        },
        onError: (error) => {
          // رسائل الباك هنا تحتوي معرّفات GUID، فنشرح السبب بلغة بسيطة
          const status = toApiError(error).status
          setErrorMessage(
            status === 404
              ? t('sheets.noMatchingConfig')
              : status === 409
                ? t('sheets.sharedQuestion')
                : describeApiError(error, t, 'sheets.questionSaveFailed'),
          )
        },
      },
    )
  }

  const formId = `question-${question.id}`

  return (
    <form
      onSubmit={handleSubmit(submit)}
      noValidate
      aria-label={t('sheets.editQuestionFor', { text: question.text })}
      className="mt-4 space-y-4 rounded-xl border border-teal-100 bg-teal-50/40 p-4"
    >
      {errorMessage && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-800"
        >
          <AlertCircle aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
          <p className="leading-6">{errorMessage}</p>
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-3">
        <Field label={t('sheets.type')} htmlFor={`${formId}-type`} error={errors.type?.message}>
          <Controller
            name="type"
            control={control}
            render={({ field }) => (
              <Select
                id={`${formId}-type`}
                ref={field.ref}
                value={field.value}
                onValueChange={field.onChange}
                options={[
                  { value: '', label: t('sheets.chooseType'), disabled: true },
                  ...QUESTION_TYPES.map((value) => ({
                    value,
                    label: t(`sheets.types.${value}`),
                  })),
                ]}
              />
            )}
          />
        </Field>

        {needsField(type) && (
          <Field
            label={t('sheets.field')}
            htmlFor={`${formId}-field`}
            error={errors.fieldId?.message}
            hint={targetFromField ? t('sheets.fieldTargetHint') : t('sheets.fieldHint')}
          >
            <Controller
              name="fieldId"
              control={control}
              render={({ field }) => (
                <Select
                  id={`${formId}-field`}
                  ref={field.ref}
                  value={field.value}
                  onValueChange={field.onChange}
                  options={[
                    { value: '', label: t('sheets.chooseField'), disabled: true },
                    ...fieldOptions.map((item) => ({ value: String(item.id), label: item.name })),
                  ]}
                />
              )}
            />
          </Field>
        )}

        {needsTarget(type) && (
          <Field
            label={t('sheets.target')}
            htmlFor={`${formId}-target`}
            error={errors.target?.message}
          >
            <Controller
              name="target"
              control={control}
              render={({ field }) => (
                <Select
                  id={`${formId}-target`}
                  ref={field.ref}
                  value={field.value}
                  onValueChange={field.onChange}
                  disabled={targetFromField}
                  options={[
                    {
                      value: '',
                      label: targetFromField ? t('sheets.targetFromField') : t('sheets.chooseTarget'),
                      disabled: true,
                    },
                    ...targetOptions.map((value) => ({
                      value,
                      label: t(`sheets.targets.${value}`),
                    })),
                  ]}
                />
              )}
            />
          </Field>
        )}
      </div>

      <p className="text-xs leading-6 text-slate-500">
        {type ? t(`sheets.typeHints.${type}`) : t('sheets.chooseTypeHint')}
      </p>

      {needsOptions(type) && (
        <fieldset className="space-y-3">
          <legend className="text-sm font-medium text-slate-800">{t('sheets.options')}</legend>
          <p className="text-xs leading-6 text-slate-500">
            {type === 'Boolean' ? t('sheets.booleanHint') : t('sheets.optionsHint')}
          </p>

          {optionRows.map((row, index) => {
            const optionErrors = errors.options?.[index]
            return (
              <div
                key={row.id}
                className="space-y-2 rounded-lg border border-slate-200 bg-white p-3"
                data-option-row={index}
              >
                <div className="flex items-start gap-2">
                  <div className="flex-1 space-y-1">
                    <label htmlFor={`${formId}-option-${index}`} className="sr-only">
                      {t('sheets.optionText', { number: index + 1 })}
                    </label>
                    <Input
                      id={`${formId}-option-${index}`}
                      dir="auto"
                      maxLength={OPTION_TEXT_MAX}
                      placeholder={t('sheets.optionText', { number: index + 1 })}
                      aria-invalid={Boolean(optionErrors?.optionText)}
                      {...register(`options.${index}.optionText`)}
                    />
                    {optionErrors?.optionText?.message && (
                      <p className="text-xs text-destructive">
                        {t(optionErrors.optionText.message, { max: OPTION_TEXT_MAX })}
                      </p>
                    )}
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => remove(index)}
                    aria-label={t('sheets.removeOption', { number: index + 1 })}
                  >
                    <Trash2 aria-hidden="true" />
                  </Button>
                </div>
                <Controller
                  name={`options.${index}.tagIds`}
                  control={control}
                  render={({ field }) => (
                    <TagPicker
                      id={`${formId}-option-${index}-tags`}
                      known={knownTags}
                      value={field.value}
                      onChange={field.onChange}
                      invalid={Boolean(optionErrors?.tagIds)}
                    />
                  )}
                />
                {optionErrors?.tagIds?.message && (
                  <p className="text-xs text-destructive">{t(optionErrors.tagIds.message)}</p>
                )}
              </div>
            )
          })}

          {errors.options?.message && (
            <p className="text-sm text-destructive">{t(errors.options.message)}</p>
          )}
          {errors.options?.root?.message && (
            <p className="text-sm text-destructive">{t(errors.options.root.message)}</p>
          )}

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => append({ optionText: '', tagIds: [] })}
            disabled={optionRows.length >= maxOptions}
          >
            <Plus aria-hidden="true" />
            {t('sheets.addOption')}
          </Button>
        </fieldset>
      )}

      <div className="flex flex-wrap justify-end gap-2 border-t border-teal-100 pt-4">
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={onClose}
          disabled={mutation.isPending}
        >
          {t('actions.cancel')}
        </Button>
        <Button type="submit" size="sm" disabled={mutation.isPending}>
          {mutation.isPending ? t('sheets.saving') : t('sheets.saveQuestion')}
        </Button>
      </div>
    </form>
  )
}

function Field({
  label,
  htmlFor,
  error,
  hint,
  children,
}: {
  label: string
  htmlFor: string
  error?: string
  hint?: string
  children: ReactNode
}) {
  const { t } = useTranslation()
  return (
    <div className="space-y-1.5">
      <label htmlFor={htmlFor} className="text-xs font-medium text-slate-600">
        {label}
      </label>
      {children}
      {error ? (
        <p className="text-xs text-destructive">{t(error)}</p>
      ) : hint ? (
        <p className="text-xs leading-5 text-slate-500">{hint}</p>
      ) : null}
    </div>
  )
}
