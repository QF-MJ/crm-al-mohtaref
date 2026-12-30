import { Link, useLocation } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { GraduationCap, Phone, UserRound } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { paths } from '@/app/router/paths'
import {
  contactStatusBadgeVariant,
  contactStatusFromName,
  leadStatusBadgeVariant,
  leadStatusFromName,
} from '../leadStatuses'
import { ChangeCustomerStatusDialog } from './ChangeCustomerStatusDialog'
import type { TaskContact } from '../types'

interface TaskContactsListProps {
  contacts: TaskContact[]
  /** يُحسب من تفاصيل المهمة؛ يظهر زر التغيير فقط لمن يملك الصلاحية */
  canChangeLeadStatus?: boolean
  /** مدير الإدارة ومدير/موظف المبيعات (UpdateContactStatusCommand) */
  canChangeContactStatus?: boolean
}

const isValidLeadId = (id: string | undefined): id is string =>
  typeof id === 'string' && id.length > 0 && !/^0+-0+-0+-0+-0+$/.test(id)

// Issue and placement tasks come without students, so the profile opens by contact id
const profilePath = (contact: TaskContact) => {
  const studentId = contact.students?.[0]?.studentId
  if (studentId) return paths.studentProfile(studentId)
  return contact.id ? paths.contactProfile(contact.id) : ''
}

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
            {profilePath(contact) ? (
              <Link
                to={profilePath(contact)}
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
                const lead = student.lead
                const leadStatus = lead ? leadStatusFromName(lead.leadStatus) : undefined
                const contactStatus = lead ? contactStatusFromName(lead.contactStatus) : undefined
                const canEdit = lead && isValidLeadId(lead.id)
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
                    {lead ? (
                      <span className="flex flex-col items-end gap-1.5">
                        <span className="flex flex-wrap items-center justify-end gap-2">
                          <span className="text-slate-400">{t('tasks.customerStatus.lead.label')}</span>
                          <Badge variant={leadStatusBadgeVariant(lead.leadStatus)}>
                            {leadStatus
                              ? t(`customerStatus.lead.${leadStatus}`)
                              : lead.leadStatus || '—'}
                          </Badge>
                          {canChangeLeadStatus && canEdit && (
                            <ChangeCustomerStatusDialog
                              kind="lead"
                              leadId={lead.id}
                              studentName={student.studentName}
                              currentStatus={lead.leadStatus}
                            />
                          )}
                        </span>
                        {lead.contactStatus && (
                          <span className="flex flex-wrap items-center justify-end gap-2">
                            <span className="text-slate-400">
                              {t('tasks.customerStatus.contact.label')}
                            </span>
                            <Badge variant={contactStatusBadgeVariant(lead.contactStatus)}>
                              {contactStatus
                                ? t(`customerStatus.contact.${contactStatus}`)
                                : lead.contactStatus}
                            </Badge>
                            {canChangeContactStatus && canEdit && (
                              <ChangeCustomerStatusDialog
                                kind="contact"
                                leadId={lead.id}
                                studentName={student.studentName}
                                currentStatus={lead.contactStatus}
                              />
                            )}
                          </span>
                        )}
                      </span>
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
