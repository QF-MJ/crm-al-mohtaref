import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Check, Plus, Search } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { describeApiError, toApiError } from '@/api/errors'
import type { LookupItem } from '@/features/lookups'
import { cn } from '@/lib/utils'
import { useCreateTag } from '../api/sheets.queries'
import { TAG_NAME_MAX } from '../lib/questionRules'

const normalize = (value: string) => value.trim().replace(/\s+/g, ' ').toLocaleLowerCase()

/**
 * اختيار وسوم خيار واحد (وسم واحد على الأقل حسب QuestionOptionCommandValidator).
 * البحث يصفّي القائمة، وإن لم يوجد وسم بنفس الاسم يمكن إنشاؤه مباشرة (POST /api/tags)
 * ثم يُختار تلقائياً.
 */
export function TagPicker({
  id,
  tags,
  value,
  onChange,
  invalid = false,
}: {
  id: string
  tags: LookupItem[]
  value: string[]
  onChange: (tagIds: string[]) => void
  invalid?: boolean
}) {
  const { t } = useTranslation()
  const [query, setQuery] = useState('')
  const [createError, setCreateError] = useState('')
  const createTag = useCreateTag()

  const selected = useMemo(() => new Set(value), [value])
  const normalizedQuery = normalize(query)
  // الوسوم المختارة تظهر أولاً حتى لا تختفي عند البحث
  const visible = useMemo(
    () =>
      tags
        .filter(
          (tag) => selected.has(String(tag.id)) || normalize(tag.name).includes(normalizedQuery),
        )
        .sort((a, b) => Number(selected.has(String(b.id))) - Number(selected.has(String(a.id)))),
    [tags, selected, normalizedQuery],
  )
  const exactMatch = tags.some((tag) => normalize(tag.name) === normalizedQuery)
  const canCreate = normalizedQuery.length > 0 && !exactMatch
  const newTagName = query.trim().replace(/\s+/g, ' ')

  const toggle = (tagId: string) =>
    onChange(selected.has(tagId) ? value.filter((item) => item !== tagId) : [...value, tagId])

  const create = () => {
    if (!newTagName || newTagName.length > TAG_NAME_MAX) return
    setCreateError('')
    createTag.mutate(newTagName, {
      onSuccess: (tagId) => {
        onChange([...value, tagId])
        setQuery('')
      },
      onError: (error) =>
        setCreateError(
          // الباك يرجع 409 برسالة فارغة إذا كان الاسم موجوداً
          toApiError(error).status === 409
            ? t('sheets.tagExists')
            : describeApiError(error, t, 'sheets.tagCreateFailed'),
        ),
    })
  }

  return (
    <div
      className={cn(
        'space-y-2 rounded-lg border bg-white p-2',
        invalid ? 'border-destructive' : 'border-slate-200',
      )}
    >
      <div className="flex gap-2">
        <div className="relative flex-1">
          <Search
            aria-hidden="true"
            className="pointer-events-none absolute start-2.5 top-1/2 size-3.5 -translate-y-1/2 text-slate-400"
          />
          <Input
            id={id}
            value={query}
            maxLength={TAG_NAME_MAX}
            onChange={(event) => {
              setQuery(event.target.value)
              setCreateError('')
            }}
            onKeyDown={(event) => {
              // Enter داخل الفورم كان سيحفظ السؤال كله؛ هنا يعني "أنشئ الوسم"
              if (event.key === 'Enter') {
                event.preventDefault()
                if (canCreate) create()
              }
            }}
            placeholder={t('sheets.searchOrCreateTag')}
            aria-label={t('sheets.searchOrCreateTag')}
            className="h-8 ps-8 text-xs"
          />
        </div>
        {canCreate && (
          <Button
            type="button"
            size="sm"
            variant="outline"
            className="h-8 max-w-[45%] shrink-0 text-xs"
            onClick={create}
            disabled={createTag.isPending}
            title={newTagName}
          >
            <Plus aria-hidden="true" />
            <span className="truncate">
              {createTag.isPending
                ? t('sheets.creatingTag')
                : t('sheets.createTagNamed', { name: newTagName })}
            </span>
          </Button>
        )}
      </div>

      {createError && (
        <p role="alert" className="text-xs text-destructive">
          {createError}
        </p>
      )}

      <div
        role="group"
        aria-label={t('sheets.tags')}
        className="flex max-h-32 flex-wrap gap-1.5 overflow-y-auto pe-1"
      >
        {visible.length === 0 ? (
          <p className="py-1 text-xs text-slate-500">
            {canCreate ? t('sheets.noTagsMatchCreate') : t('sheets.noTagsMatch')}
          </p>
        ) : (
          visible.map((tag) => {
            const active = selected.has(String(tag.id))
            return (
              <button
                key={tag.id}
                type="button"
                aria-pressed={active}
                onClick={() => toggle(String(tag.id))}
                className={cn(
                  'inline-flex min-h-7 max-w-full items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-medium leading-4 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 focus-visible:ring-offset-2',
                  active
                    ? 'border-teal-600 bg-teal-50 text-teal-800'
                    : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50',
                )}
              >
                {active && <Check aria-hidden="true" className="size-3" />}
                <span dir="auto" className="max-w-40 truncate">
                  {tag.name}
                </span>
              </button>
            )
          })
        )}
      </div>
    </div>
  )
}
