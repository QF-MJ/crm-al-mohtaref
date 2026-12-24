import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Check, ChevronLeft, ChevronRight, UserRound, X } from 'lucide-react'
import { ToolbarSearch } from '@/components/common/ListToolbar'
import { cn } from '@/lib/utils'
import { useContacts } from '../api/contacts.queries'
import type { Contact, ContactFilters } from '../types'

/** جهة اتصال مختارة مع طالب واحد منها */
export interface PickedContact {
  contactId: string
  contactName: string
  studentId: string
  studentName: string
}

/** فلاتر البحث المسموحة لموظف خدمة العملاء في GET /api/contacts (GetContactsQueryHandler) */
const SEARCH_FIELDS = ['contactName', 'studentName', 'phoneNumber'] as const
type SearchField = (typeof SEARCH_FIELDS)[number]

/**
 * اختيار عملاء من GET /api/contacts مع طالب واحد لكل عميل.
 * الاختيارات محفوظة في value (عند الأب)، وليست مرتبطة بنتائج البحث:
 * تغيير البحث أو الصفحة لا يمسح أي عميل مختار.
 */
export function ContactPicker({
  value,
  onChange,
  invalid = false,
}: {
  value: PickedContact[]
  onChange: (value: PickedContact[]) => void
  invalid?: boolean
}) {
  const { t } = useTranslation()
  const [field, setField] = useState<SearchField>('contactName')
  const [query, setQuery] = useState('')
  const [pageNumber, setPageNumber] = useState(1)

  const filters: ContactFilters = { pageNumber, [field]: query || undefined }
  const contactsQuery = useContacts(filters)
  const contacts = contactsQuery.data?.items ?? []
  const hasNextPage = Boolean(contactsQuery.data?.page?.hasNextPage)

  const pickedByContact = new Map(value.map((item) => [item.contactId, item]))

  // طالب واحد لكل عميل: اختيار طالب آخر من نفس العميل يستبدل الأول، والضغط على المختار يلغيه
  const toggleStudent = (contact: Contact, studentId: string, studentName: string) => {
    const current = pickedByContact.get(contact.id)
    const rest = value.filter((item) => item.contactId !== contact.id)
    if (current?.studentId === studentId) {
      onChange(rest)
      return
    }
    const picked = { contactId: contact.id, contactName: contact.name, studentId, studentName }
    // نحافظ على ترتيب الاختيار: الاستبدال يبقى في مكانه، والجديد يُضاف في الآخر
    onChange(
      current
        ? value.map((item) => (item.contactId === contact.id ? picked : item))
        : [...rest, picked],
    )
  }

  const remove = (contactId: string) =>
    onChange(value.filter((item) => item.contactId !== contactId))

  const changeField = (next: SearchField) => {
    setField(next)
    setPageNumber(1)
  }

  const changeQuery = (next: string) => {
    setQuery(next)
    setPageNumber(1)
  }

  return (
    <div className="space-y-4">
      <div aria-live="polite" className="space-y-2">
        <p className="text-sm font-medium text-foreground">
          {t('contacts.picker.selected', { count: value.length })}
        </p>
        {value.length === 0 ? (
          <p
            className={cn(
              'rounded-xl border border-dashed px-3 py-3 text-center text-xs',
              invalid
                ? 'border-destructive/60 text-destructive'
                : 'border-border text-muted-foreground',
            )}
          >
            {t('contacts.picker.noneSelected')}
          </p>
        ) : (
          <ul className="flex flex-wrap gap-2">
            {value.map((item) => (
              <li
                key={item.contactId}
                className="inline-flex max-w-full items-center gap-1.5 rounded-full border border-primary/30 bg-primary/5 py-1 pe-1 ps-3 text-xs"
              >
                <span className="truncate" dir="auto">
                  <span className="font-semibold text-foreground">{item.contactName}</span>
                  <span className="text-muted-foreground"> · {item.studentName}</span>
                </span>
                <button
                  type="button"
                  onClick={() => remove(item.contactId)}
                  aria-label={t('contacts.picker.remove', { name: item.contactName })}
                  className="grid size-5 shrink-0 place-items-center rounded-full text-muted-foreground hover:bg-primary/10 hover:text-foreground"
                >
                  <X aria-hidden="true" className="size-3" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="space-y-2 rounded-xl border border-border p-3">
        <div
          role="radiogroup"
          aria-label={t('contacts.picker.searchBy')}
          className="flex flex-wrap gap-1"
        >
          {SEARCH_FIELDS.map((option) => (
            <button
              key={option}
              type="button"
              role="radio"
              aria-checked={field === option}
              onClick={() => changeField(option)}
              className={cn(
                'rounded-full px-3 py-1 text-xs transition-colors',
                field === option
                  ? 'bg-primary font-semibold text-primary-foreground'
                  : 'bg-muted text-muted-foreground hover:text-foreground',
              )}
            >
              {t(`contacts.picker.fields.${option}`)}
            </button>
          ))}
        </div>

        <ToolbarSearch
          // مفتاح جديد عند تغيير الحقل يفرّغ مربع البحث مع الفلتر
          key={field}
          value={query}
          onChange={changeQuery}
          placeholder={t(`contacts.picker.placeholders.${field}`)}
          className="sm:w-full"
        />

        <p className="text-xs text-muted-foreground">{t('contacts.picker.hint')}</p>

        {contactsQuery.isLoading ? (
          <div className="space-y-2" aria-busy="true">
            {[0, 1, 2].map((index) => (
              <div key={index} className="h-14 animate-pulse rounded-lg bg-muted" />
            ))}
          </div>
        ) : contactsQuery.isError ? (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-rose-50 px-3 py-2 text-xs text-rose-800">
            <span>{t('contacts.picker.loadFailed')}</span>
            <button
              type="button"
              onClick={() => void contactsQuery.refetch()}
              className="font-medium underline"
            >
              {t('actions.retry')}
            </button>
          </div>
        ) : contacts.length === 0 ? (
          <p className="py-4 text-center text-xs text-muted-foreground">
            {t('contacts.picker.empty')}
          </p>
        ) : (
          <ul
            className={cn(
              'max-h-80 divide-y divide-border overflow-y-auto rounded-lg border border-border transition-opacity',
              contactsQuery.isFetching && 'opacity-60',
            )}
          >
            {contacts.map((contact) => {
              const picked = pickedByContact.get(contact.id)
              return (
                <li key={contact.id} className="space-y-1.5 px-3 py-2.5">
                  <p className="flex items-center gap-1.5 text-sm font-medium text-foreground">
                    <UserRound aria-hidden="true" className="size-3.5 text-muted-foreground" />
                    <span className="truncate" dir="auto">
                      {contact.name || '—'}
                    </span>
                  </p>
                  {contact.students.length === 0 ? (
                    <p className="text-xs text-muted-foreground">
                      {t('contacts.picker.noStudents')}
                    </p>
                  ) : (
                    <div className="flex flex-wrap gap-1.5">
                      {contact.students.map((student) => {
                        const selected = picked?.studentId === student.id
                        return (
                          <button
                            key={student.id}
                            type="button"
                            aria-pressed={selected}
                            onClick={() => toggleStudent(contact, student.id, student.name)}
                            className={cn(
                              'inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs transition-colors',
                              selected
                                ? 'border-primary bg-primary text-primary-foreground'
                                : 'border-border text-foreground/80 hover:border-primary/50 hover:bg-primary/5',
                            )}
                          >
                            {selected && <Check aria-hidden="true" className="size-3" />}
                            <span dir="auto">{student.name || '—'}</span>
                          </button>
                        )
                      })}
                    </div>
                  )}
                </li>
              )
            })}
          </ul>
        )}

        {(pageNumber > 1 || hasNextPage) && (
          <div className="flex items-center justify-between text-xs">
            <button
              type="button"
              disabled={pageNumber <= 1 || contactsQuery.isFetching}
              onClick={() => setPageNumber((page) => Math.max(1, page - 1))}
              className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-primary hover:bg-muted disabled:text-muted-foreground disabled:hover:bg-transparent"
            >
              <ChevronRight aria-hidden="true" className="size-3.5 rtl:rotate-0 ltr:rotate-180" />
              {t('pagination.previous')}
            </button>
            <span className="text-muted-foreground">
              {t('contacts.picker.page', { page: pageNumber })}
            </span>
            <button
              type="button"
              disabled={!hasNextPage || contactsQuery.isFetching}
              onClick={() => setPageNumber((page) => page + 1)}
              className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-primary hover:bg-muted disabled:text-muted-foreground disabled:hover:bg-transparent"
            >
              {t('pagination.next')}
              <ChevronLeft aria-hidden="true" className="size-3.5 rtl:rotate-0 ltr:rotate-180" />
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
