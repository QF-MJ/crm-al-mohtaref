import { Link, useLocation } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { GraduationCap, Phone, UserRound } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { paths } from '@/app/router/paths'
import { leadStatusBadgeVariant, leadStatusFromName } from '../leadStatuses'
import { contactStatusBadgeVariant, contactStatusFromValue } from '../contactStatuses'
import { ChangeLeadStatusDialog } from './ChangeLeadStatusDialog'
import type { TaskContact } from '../types'

interface TaskContactsListProps {
  contacts: TaskContact[]
  /** يُحسب من تفاصيل المهمة؛ يظهر تعديل حالة العميل فقط لمن يملك الصلاحية */
  canChangeLeadStatus?: boolean
  /** تعديل حالة التواصل (ContactStatus) حسب صلاحية المستخدم في الباك */
  canChangeContactStatus?: boolean
}

const isValidLeadId = (id: string | undefined): id is string =>
  typeof id === 'string' && id.length > 0 && !/^0+-0+-0+-0+-0+$/.test(id)

// جهة التواصل = ولي الأمر، وقد يتبعه أكثر من طالب.
// الطلاب وحالة كل طالب في الحملة يظهرون فقط حين يرسلهم الباك (سياق الحملات، وليس المشاكل).
export function TaskContactsList({
  contacts,
  canChangeLeadStatus = false,
  canChangeContactStatus = false,
}: TaskContactsListProps) {
  const { t } = useTranslation()
  const location = useLocation()
  const backTo = `${location.pathname}${location.search}`

  if (contacts.length === 0) {
    return <p className="text-sm text-slate-500">{t('tasks.noContacts')}</p>
  }

  return (
    <ul className="space-y-3">
      {contacts.map((contact) => (
        <li key={contact.id} className="rounded-xl border border-slate-200 bg-slate-50/60 p-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            {contact.students?.[0]?.studentId ? (
              <Link
                to={paths.studentProfile(contact.students[0].studentId)}
                state={{ from: backTo, fromLabel: t('tasks.backToTask') }}
                className="flex items-center gap-2 text-sm font-medium text-slate-800 underline-offset-2 hover:text-teal-700 hover:underline"
              >
                <UserRound aria-hidden="true" className="size-4 text-slate-400" />
                <span dir="auto">{contact.fullName || '—'}</span>
              </Link>
            ) : (
              <span className="flex items-center gap-2 text-sm font-medium text-slate-800">
                <UserRound aria-hidden="true" className="size-4 text-slate-400" />
                <span dir="auto">{contact.fullName || '—'}</span>
              </span>
            )}
            <a
              href={`tel:${contact.phoneNumber}`}
              className="flex items-center gap-1.5 text-xs text-teal-700 hover:underline"
              dir="ltr"
            >
              <Phone aria-hidden="true" className="size-3.5" />
              {contact.phoneNumber}
            </a>
          </div>

          {contact.students && contact.students.length > 0 && (
            <ul className="mt-2 space-y-1.5 border-t border-slate-200 pt-2">
              {contact.students.map((student) => {
                const leadStatus = student.lead
                  ? leadStatusFromName(student.lead.status)
                  : undefined
                const contactStatusValue = contactStatusFromValue(
                  student.lead?.contactStatus,
                )
                return (
                  <li
                    key={student.studentId}
                    className="flex flex-wrap items-center justify-between gap-2 text-xs"
                  >
                    {student.studentId ? (
                      <Link
                        to={paths.studentProfile(student.studentId)}
                        state={{ from: backTo, fromLabel: t('tasks.backToTask') }}
                        className="flex items-center gap-1.5 text-slate-600 underline-offset-2 hover:text-teal-700 hover:underline"
                      >
                        <GraduationCap aria-hidden="true" className="size-3.5 text-slate-400" />
                        <span dir="auto">{student.studentName || '—'}</span>
                      </Link>
                    ) : (
                      <span className="flex items-center gap-1.5 text-slate-600">
                        <GraduationCap aria-hidden="true" className="size-3.5 text-slate-400" />
                        <span dir="auto">{student.studentName || '—'}</span>
                      </span>
                    )}
                    {student.lead ? (
                      <div className="flex flex-wrap items-center justify-end gap-x-4 gap-y-2">
                        <div className="grid grid-cols-[auto_1fr] items-center gap-x-2.5 gap-y-1.5 text-xs">
                          <span className="text-slate-500">{t('tasks.contactStatusShort')}</span>
                          <span className="justify-self-start">
                            {contactStatusValue ? (
                              <Badge variant={contactStatusBadgeVariant(contactStatusValue)}>
                                {t(`tasks.contactStatus.${contactStatusValue}`)}
                              </Badge>
                            ) : (
                              <Badge variant="neutral" dot={false}>
                                {t('tasks.contactStatusNotSet')}
                              </Badge>
                            )}
                          </span>
                          <span className="text-slate-500">{t('tasks.leadStatusShort')}</span>
                          <span className="justify-self-start">
                            <Badge variant={leadStatusBadgeVariant(student.lead.status)}>
                              {leadStatus
                                ? t(`tasks.leadStatus.${leadStatus}`)
                                : student.lead.status || '—'}
                            </Badge>
                          </span>
                        </div>
                        {(canChangeLeadStatus || canChangeContactStatus) &&
                          isValidLeadId(student.lead.id) && (
                            <ChangeLeadStatusDialog
                              leadId={student.lead.id}
                              studentName={student.studentName}
                              currentStatus={student.lead.status}
                              currentContactStatus={contactStatusValue}
                              canChangeLeadStatus={canChangeLeadStatus}
                              canChangeContactStatus={canChangeContactStatus}
                            />
                          )}
                      </div>
                    ) : (
                      <span className="text-slate-400">{t('tasks.noLeadStatus')}</span>
                    )}
                  </li>
                )
              })}
            </ul>
          )}
        </li>
      ))}
    </ul>
  )
}
