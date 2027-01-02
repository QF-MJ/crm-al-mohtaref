import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { AlertCircle } from 'lucide-react'
import { describeApiError } from '@/api/errors'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { LoadMoreButton, useLookupOptions } from '@/features/lookups'
import { useContactProfile } from '../api/contacts.profile.queries'
import { useUpdateStudent } from '../api/contacts.queries'

const STUDENT_NAME_MAX = 200

interface StudentEditDialogProps {
  studentId: string
  currentName: string
  onClose: () => void
}

/**
 * PUT /api/students/{studentId} { fullName, tagIds }.
 * الباك يستبدل وسوم الطالب بالقائمة المرسلة (SynchronizeTags)، لذلك نقرأ الوسوم الحالية أولاً
 * (قسم StudentTags) ولا نسمح بالحفظ قبل وصولها، حتى لا تُحذف الوسوم بالخطأ.
 * الصلاحية النهائية في الباك؛ أي رفض يظهر برسالته كما هي.
 */
export function StudentEditDialog({ studentId, currentName, onClose }: StudentEditDialogProps) {
  const { t } = useTranslation()
  const [name, setName] = useState(currentName)
  // null = لم يغيّر المستخدم شيئاً بعد، فنعتمد الوسوم الحالية من الباك
  const [editedTagIds, setTagIds] = useState<string[] | null>(null)
  const [error, setError] = useState('')
  const tagsQuery = useContactProfile({ studentId }, ['StudentTags'])
  const mutation = useUpdateStudent()

  const currentTags = tagsQuery.data?.student?.tags
  const tagIds = editedTagIds ?? currentTags?.map((tag) => tag.id) ?? null

  const tagOptions = useLookupOptions('tags', {
    selectedIds: tagIds ?? [],
    known: currentTags,
  })
  const searching = tagOptions.query.trim() !== ''
  const allTags = searching
    ? tagOptions.items
    : [...tagOptions.selected, ...tagOptions.items.filter((tag) => !tagIds?.includes(tag.id))]
  const tagsError = tagsQuery.isError ? describeApiError(tagsQuery.error, t) : ''

  const save = () => {
    if (!name.trim()) {
      setError(t('validation.required'))
      return
    }
    if (tagIds === null) return
    setError('')
    mutation.mutate(
      { studentId, input: { fullName: name.trim(), tagIds } },
      {
        onSuccess: () => {
          toast.success(t('contacts.studentEdit.saved'))
          onClose()
        },
        onError: (requestError) => setError(describeApiError(requestError, t)),
      },
    )
  }

  const toggle = (id: string) =>
    setTagIds(() => {
      const current = tagIds ?? []
      return current.includes(id) ? current.filter((item) => item !== id) : [...current, id]
    })

  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-black/40 p-4" role="presentation">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="student-edit-title"
        className="w-full max-w-md space-y-4 rounded-2xl border bg-card p-5 shadow-lg"
      >
        <h2 id="student-edit-title" className="text-base font-semibold">
          {t('contacts.studentEdit.title')}
        </h2>

        <label className="block space-y-1.5 text-sm">
          <span className="font-medium">{t('contacts.studentEdit.name')}</span>
          <Input
            id="student-name"
            dir="auto"
            maxLength={STUDENT_NAME_MAX}
            value={name}
            onChange={(event) => setName(event.target.value)}
          />
        </label>

        <fieldset className="space-y-1.5">
          <legend className="text-sm font-medium">{t('contacts.tags')}</legend>
          {tagsError ? (
            <p role="alert" className="text-xs text-destructive">
              {tagsError}
            </p>
          ) : tagIds === null ? (
            <p className="text-xs text-muted-foreground">{t('contacts.studentEdit.loadingTags')}</p>
          ) : (
            <div className="space-y-2">
              {(searching || tagOptions.hasMore || allTags.length > 8) && (
                <Input
                  type="search"
                  value={tagOptions.query}
                  onChange={(event) => tagOptions.onQueryChange(event.target.value)}
                  placeholder={t('contacts.edit.searchTags')}
                  aria-label={t('contacts.edit.searchTags')}
                  className="h-8 text-xs"
                />
              )}
              {tagOptions.isError && (
                <p role="alert" className="text-xs text-destructive">
                  {t('shell.optionsFailed')}{' '}
                  <button
                    type="button"
                    onClick={tagOptions.retry}
                    className="font-medium underline"
                  >
                    {t('actions.retry')}
                  </button>
                </p>
              )}
              {allTags.length === 0 && !tagOptions.isError && (
                <p className="text-xs text-muted-foreground">
                  {tagOptions.isLoading || tagOptions.isSearching
                    ? t('shell.loadingOptions')
                    : searching
                      ? t('contacts.edit.noTagsMatch')
                      : t('contacts.profile.emptySection')}
                </p>
              )}
              <div className="flex max-h-40 flex-wrap gap-1.5 overflow-y-auto">
                {allTags.map((tag) => {
                  const id = String(tag.id)
                  return (
                    <label
                      key={id}
                      className="flex cursor-pointer items-center gap-1.5 rounded-md border border-border px-2 py-1 text-xs"
                    >
                      <input
                        type="checkbox"
                        checked={tagIds.includes(id)}
                        onChange={() => toggle(id)}
                        className="accent-teal-700"
                      />
                      {tag.name}
                    </label>
                  )
                })}
                <LoadMoreButton options={tagOptions} />
              </div>
            </div>
          )}
        </fieldset>

        {error && (
          <p
            role="alert"
            className="flex items-start gap-2 rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-800"
          >
            <AlertCircle aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
            {error}
          </p>
        )}

        <div className="flex justify-end gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onClose}
            disabled={mutation.isPending}
          >
            {t('actions.cancel')}
          </Button>
          <Button
            type="button"
            size="sm"
            onClick={save}
            disabled={mutation.isPending || tagIds === null}
          >
            {mutation.isPending ? t('tasks.saving') : t('contacts.studentEdit.save')}
          </Button>
        </div>
      </div>
    </div>
  )
}
