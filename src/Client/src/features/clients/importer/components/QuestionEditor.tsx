import { useId, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { Check, Loader2, Plus, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select, type SelectOption } from '@/components/ui/select'
import { describeApiError } from '@/api/errors'
import { cn } from '@/lib/utils'
import type { LookupItem } from '@/features/lookups'
import { useUpdateSheetQuestion } from '../api/import.queries'
import {
  draftFromConfig,
  MAX_OPTION_TEXT,
  newOptionDraft,
  OPTION_TYPES,
  toUpdateRequest,
  validateDraft,
  type OptionDraft,
  type QuestionDraft,
} from '../constants'
import { QUESTION_TARGETS, QUESTION_TYPES, type QuestionType, type SheetQuestion } from '../types'
import { Notice } from './StepParts'

interface QuestionEditorProps {
  sheetId: string
  question: SheetQuestion
  tags: LookupItem[]
  fields: LookupItem[]
  onClose: () => void
}

export function QuestionEditor({ sheetId, question, tags, fields, onClose }: QuestionEditorProps) {
  const { t } = useTranslation()
  const typeLabelId = useId()
  const targetLabelId = useId()
  const fieldLabelId = useId()
  const [draft, setDraft] = useState<QuestionDraft>(() => draftFromConfig(question.config))
  const [showErrors, setShowErrors] = useState(false)
  const [serverError, setServerError] = useState('')
  const update = useUpdateSheetQuestion(sheetId)

  const typeOptions = useMemo<SelectOption[]>(
    () =>
      QUESTION_TYPES.map((type) => ({
        value: type,
        label: t(`contacts.import.mapping.types.${type}`),
      })),
    [t],
  )
  const targetOptions = useMemo<SelectOption[]>(
    () => [
      { value: '', label: t('contacts.import.mapping.chooseTarget'), disabled: true },
      ...QUESTION_TARGETS.map((target) => ({
        value: target,
        label: t(`contacts.import.mapping.targets.${target}`),
      })),
    ],
    [t],
  )
  const fieldOptions = useMemo<SelectOption[]>(
    () => [
      { value: '', label: t('contacts.import.mapping.chooseField'), disabled: true },
      ...fields.map((field) => ({ value: field.id, label: field.name })),
    ],
    [fields, t],
  )

  const error = validateDraft(draft)
  const isOptionType = OPTION_TYPES.includes(draft.type)

  const changeType = (value: string) => {
    const type = value as QuestionType
    setDraft((current) => ({
      ...current,
      type,
      // سؤال نعم/لا يبدأ بخيارين جاهزين ليُضاف لهما الوسوم فقط
      options:
        type === 'Boolean' && current.options.length === 0
          ? [newOptionDraft(t('contacts.import.mapping.yes')), newOptionDraft(t('contacts.import.mapping.no'))]
          : current.options,
    }))
  }

  const updateOption = (key: string, patch: Partial<OptionDraft>) =>
    setDraft((current) => ({
      ...current,
      options: current.options.map((option) =>
        option.key === key ? { ...option, ...patch } : option,
      ),
    }))

  const removeOption = (key: string) =>
    setDraft((current) => ({
      ...current,
      options: current.options.filter((option) => option.key !== key),
    }))

  const addOption = () =>
    setDraft((current) => ({ ...current, options: [...current.options, newOptionDraft()] }))

  const save = () => {
    setShowErrors(true)
    setServerError('')
    if (error) return
    update.mutate(
      { questionId: question.id, body: toUpdateRequest(draft) },
      {
        onSuccess: () => {
          toast.success(t('contacts.import.mapping.saved'))
          onClose()
        },
        onError: (saveError) =>
          setServerError(describeApiError(saveError, t, 'contacts.import.errors.saveQuestion')),
      },
    )
  }

  return (
    <div className="space-y-4 rounded-xl border border-teal-100 bg-teal-50/30 p-4">
      <div className="grid gap-3 sm:grid-cols-3">
        <div className="space-y-1.5">
          <span id={typeLabelId} className="block text-xs font-medium text-slate-500">
            {t('contacts.import.mapping.type')}
          </span>
          <Select
            aria-labelledby={typeLabelId}
            value={draft.type}
            options={typeOptions}
            onValueChange={changeType}
          />
        </div>

        {draft.type !== 'Skip' && (
          <div className="space-y-1.5">
            <span id={targetLabelId} className="block text-xs font-medium text-slate-500">
              {t('contacts.import.mapping.target')}
            </span>
            <Select
              aria-labelledby={targetLabelId}
              value={draft.target}
              options={targetOptions}
              onValueChange={(target) => setDraft((current) => ({ ...current, target }))}
              aria-invalid={(showErrors && error === 'targetRequired') || undefined}
            />
          </div>
        )}

        {draft.type === 'Text' && (
          <div className="space-y-1.5">
            <span id={fieldLabelId} className="block text-xs font-medium text-slate-500">
              {t('contacts.import.mapping.field')}
            </span>
            <Select
              aria-labelledby={fieldLabelId}
              value={draft.fieldId}
              options={fieldOptions}
              onValueChange={(fieldId) => setDraft((current) => ({ ...current, fieldId }))}
              aria-invalid={(showErrors && error === 'fieldRequired') || undefined}
            />
          </div>
        )}
      </div>

      <p className="text-xs leading-6 text-slate-500">
        {t(`contacts.import.mapping.typeHints.${draft.type}`)}
      </p>

      {draft.type === 'Text' && fields.length === 0 && (
        <Notice tone="warning">{t('contacts.import.mapping.noFields')}</Notice>
      )}

      {isOptionType && (
        <div className="space-y-3">
          <p className="text-xs font-medium text-slate-500">
            {t('contacts.import.mapping.options')}
          </p>
          {tags.length === 0 && (
            <Notice tone="warning">{t('contacts.import.mapping.noTags')}</Notice>
          )}
          <ul className="space-y-3">
            {draft.options.map((option, index) => (
              <OptionRow
                key={option.key}
                index={index}
                option={option}
                tags={tags}
                onChange={(patch) => updateOption(option.key, patch)}
                onRemove={() => removeOption(option.key)}
              />
            ))}
          </ul>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={addOption}
            disabled={draft.type === 'Boolean' && draft.options.length >= 2}
          >
            <Plus aria-hidden="true" />
            {t('contacts.import.mapping.addOption')}
          </Button>
        </div>
      )}

      {showErrors && error && (
        <Notice tone="error">{t(`contacts.import.mapping.errors.${error}`)}</Notice>
      )}
      {serverError && <Notice tone="error">{serverError}</Notice>}

      <div className="flex flex-wrap items-center justify-end gap-2">
        <Button type="button" variant="outline" onClick={onClose} disabled={update.isPending}>
          {t('contacts.import.cancel')}
        </Button>
        <Button type="button" onClick={save} disabled={update.isPending}>
          {update.isPending && <Loader2 aria-hidden="true" className="animate-spin" />}
          {t('contacts.import.mapping.save')}
        </Button>
      </div>
    </div>
  )
}

function OptionRow({
  index,
  option,
  tags,
  onChange,
  onRemove,
}: {
  index: number
  option: OptionDraft
  tags: LookupItem[]
  onChange: (patch: Partial<OptionDraft>) => void
  onRemove: () => void
}) {
  const { t } = useTranslation()
  const label = t('contacts.import.mapping.optionLabel', { index: index + 1 })

  const toggleTag = (tagId: string) =>
    onChange({
      tagIds: option.tagIds.includes(tagId)
        ? option.tagIds.filter((id) => id !== tagId)
        : [...option.tagIds, tagId],
    })

  return (
    <li className="space-y-2 rounded-lg border border-slate-200 bg-white p-3">
      <div className="flex items-center gap-2">
        <Input
          value={option.text}
          onChange={(event) => onChange({ text: event.target.value })}
          maxLength={MAX_OPTION_TEXT}
          placeholder={t('contacts.import.mapping.optionPlaceholder')}
          aria-label={label}
          className="h-9 flex-1"
          dir="auto"
        />
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={onRemove}
          aria-label={t('contacts.import.mapping.removeOption', { index: index + 1 })}
        >
          <Trash2 aria-hidden="true" />
        </Button>
      </div>
      <div
        role="group"
        aria-label={t('contacts.import.mapping.optionTags', { index: index + 1 })}
        className="flex flex-wrap gap-1.5"
      >
        {tags.map((tag) => {
          const selected = option.tagIds.includes(tag.id)
          return (
            <button
              key={tag.id}
              type="button"
              aria-pressed={selected}
              onClick={() => toggleTag(tag.id)}
              className={cn(
                'inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium ring-1 ring-inset transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50',
                selected
                  ? 'bg-teal-50 text-teal-800 ring-teal-300'
                  : 'bg-white text-slate-600 ring-slate-200 hover:bg-slate-50',
              )}
            >
              {selected && <Check aria-hidden="true" className="size-3" />}
              {tag.name}
            </button>
          )
        })}
      </div>
    </li>
  )
}
