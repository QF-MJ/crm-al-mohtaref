import { useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { ExternalLink, Pencil } from 'lucide-react'
import { describeApiError } from '@/api/errors'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { ErrorState } from '@/components/common/ErrorState'
import { paths } from '@/app/router/paths'
import { useUpdateNote } from '../api/contacts.queries'
import type { ProfileTabKey } from '../lib/profileSections'
import type {
  ContactCustomerServiceOverview,
  ContactNote,
  ContactSalesOverview,
  UnifiedProfile,
} from '../types'
import { NoteForm } from './NoteForm'
import type { NoteFormValues } from '../schemas/note.schema'

interface ProfileTabPanelProps {
  tab: ProfileTabKey
  data: UnifiedProfile | undefined
  isLoading: boolean
  error: unknown
  onRetry: () => void
  contactName: string
}

/** محتوى تبويب واحد من الملف الموحد، من رد GET /contacts/profile لأقسام هذا التبويب فقط */
export function ProfileTabPanel({
  tab,
  data,
  isLoading,
  error,
  onRetry,
  contactName,
}: ProfileTabPanelProps) {
  const { t } = useTranslation()

  if (isLoading) {
    return (
      <div className="space-y-2 p-4" aria-busy="true">
        {Array.from({ length: 4 }, (_unused, index) => (
          <div key={index} className="h-9 animate-pulse rounded-md bg-muted" />
        ))}
      </div>
    )
  }
  if (error) {
    return <ErrorState error={error} onRetry={onRetry} />
  }

  const contact = data?.contact
  const student = data?.student

  switch (tab) {
    case 'overview':
      return (
        <div className="space-y-6 p-4">
          {contact?.overview?.sales && <SalesOverview data={contact.overview.sales} />}
          {contact?.overview?.customerService && (
            <CustomerServiceOverview data={contact.overview.customerService} />
          )}
          {!contact?.overview?.sales && !contact?.overview?.customerService && <Empty />}
        </div>
      )

    case 'notes':
      return <NotesList notes={contact?.notes ?? []} contactName={contactName} />

    case 'tags': {
      const contactTags = contact?.tags ?? []
      const studentTags = student?.tags
      return (
        <div className="space-y-4 p-4">
          <TagGroup title={t('contacts.profile.contactTag')} tags={contactTags} />
          {studentTags !== undefined && (
            <TagGroup title={t('contacts.profile.studentTag')} tags={studentTags} />
          )}
        </div>
      )
    }

    case 'tasks': {
      const tasks = contact?.tasks ?? []
      if (tasks.length === 0) return <Empty />
      return (
        <Rows>
          {tasks.map((task) => (
            <Row
              key={task.id}
              title={
                <Link to={paths.task(task.id)} className="hover:text-primary hover:underline">
                  {task.title}
                </Link>
              }
              meta={
                <>
                  <Badge variant="info">{task.type}</Badge>
                  <Badge>{task.status}</Badge>
                </>
              }
            />
          ))}
        </Rows>
      )
    }

    case 'issues': {
      const issues = contact?.customerService ?? []
      if (issues.length === 0) return <Empty />
      return (
        <Rows>
          {issues.map((issue) => (
            <Row
              key={issue.id}
              title={
                <Link to={paths.issue(issue.id)} className="hover:text-primary hover:underline">
                  {issue.title}
                </Link>
              }
            />
          ))}
        </Rows>
      )
    }

    case 'campaigns': {
      const leads = student?.campaignLeads ?? []
      if (leads.length === 0) return <Empty />
      return (
        <Rows>
          {leads.map((lead) => (
            <Row key={lead.id} title={lead.campaignTitle} meta={<Badge>{lead.leadStatus}</Badge>} />
          ))}
        </Rows>
      )
    }

    case 'enrollments': {
      const enrollments = student?.enrollments ?? []
      if (enrollments.length === 0) return <Empty />
      return (
        <Rows>
          {enrollments.map((enrollment) => (
            <Row
              key={enrollment.id}
              title={enrollment.courseName || t('contacts.profile.unknownCourse')}
              description={
                enrollment.createdByUserName
                  ? t('contacts.profile.addedBy', { name: enrollment.createdByUserName })
                  : undefined
              }
            />
          ))}
        </Rows>
      )
    }

    case 'payments': {
      const enrollments = student?.enrollments ?? []
      if (enrollments.length === 0) return <Empty />
      return (
        <div className="divide-y divide-border">
          {enrollments.map((enrollment) => (
            <section key={enrollment.id} className="space-y-2 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-semibold" dir="auto">
                  {enrollment.courseName || t('contacts.profile.unknownCourse')}
                </h3>
                {enrollment.totalPayment !== undefined && (
                  <Badge variant="success">
                    {t('contacts.profile.totalPayment', { amount: enrollment.totalPayment })}
                  </Badge>
                )}
              </div>
              {enrollment.payments?.length ? (
                <ul className="space-y-1.5">
                  {enrollment.payments.map((payment) => (
                    <li
                      key={payment.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-muted/50 px-3 py-2 text-sm"
                    >
                      <span className="tabular-nums font-medium">{payment.amount}</span>
                      <span className="text-xs text-muted-foreground">
                        {payment.createdByUserName
                          ? t('contacts.profile.addedBy', { name: payment.createdByUserName })
                          : ''}
                      </span>
                      {payment.receiptUrl && (
                        <a
                          href={payment.receiptUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 text-xs text-primary hover:underline"
                        >
                          <ExternalLink aria-hidden="true" className="size-3.5" />
                          {t('contacts.profile.receipt')}
                        </a>
                      )}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-xs text-muted-foreground">{t('contacts.profile.noPayments')}</p>
              )}
            </section>
          ))}
        </div>
      )
    }
  }
}

function NotesList({ notes, contactName }: { notes: ContactNote[]; contactName: string }) {
  const { t } = useTranslation()
  const [editingId, setEditingId] = useState<string | null>(null)
  const [error, setError] = useState('')
  const mutation = useUpdateNote()

  if (notes.length === 0) return <Empty />

  const save = (noteId: string, values: NoteFormValues) => {
    setError('')
    mutation.mutate(
      { noteId, input: values },
      {
        onSuccess: () => {
          toast.success(t('contacts.noteUpdated'))
          setEditingId(null)
        },
        // الصلاحية النهائية في الباك (صاحب الملاحظة أو مدير الإدارة): نعرض رسالته كما هي
        onError: (requestError) => setError(describeApiError(requestError, t)),
      },
    )
  }

  return (
    <Rows>
      {notes.map((note) =>
        editingId === note.id ? (
          <li key={note.id} className="p-4">
            <NoteForm
              contactName={contactName}
              title={t('contacts.noteEditTitle')}
              initialValues={{ text: note.text, source: note.source ?? 'User' }}
              isPending={mutation.isPending}
              errorMessage={error}
              onSubmit={(values) => save(note.id, values)}
              onCancel={() => {
                setEditingId(null)
                setError('')
              }}
            />
          </li>
        ) : (
          <Row
            key={note.id}
            title={note.text}
            description={
              note.createdByUserName
                ? t('contacts.profile.addedBy', { name: note.createdByUserName })
                : undefined
            }
            meta={
              <>
                {note.source && (
                  <Badge variant={note.source === 'Contact' ? 'warning' : 'neutral'}>
                    {t(`contacts.noteSource.${note.source}`)}
                  </Badge>
                )}
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  aria-label={t('contacts.noteEdit')}
                  title={t('contacts.noteEdit')}
                  onClick={() => {
                    setError('')
                    setEditingId(note.id)
                  }}
                >
                  <Pencil aria-hidden="true" />
                </Button>
              </>
            }
          />
        ),
      )}
    </Rows>
  )
}

function SalesOverview({ data }: { data: ContactSalesOverview }) {
  const { t, i18n } = useTranslation()
  const n = (value: number) => value.toLocaleString(i18n.language)
  return (
    <section className="space-y-3" aria-labelledby="sales-overview-title">
      <h3 id="sales-overview-title" className="text-sm font-semibold">
        {t('contacts.overview.salesTitle')}
      </h3>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Kpi label={t('contacts.overview.students')} value={n(data.studentsCount)} />
        <Kpi
          label={t('contacts.overview.enrolledStudents')}
          value={n(data.enrolledStudentsCount)}
          percent={data.enrolledStudentsPercentage}
        />
        <Kpi label={t('contacts.overview.campaignLeads')} value={n(data.campaignLeadsCount)} />
        <Kpi label={t('contacts.overview.enrollments')} value={n(data.enrollmentsCount)} />
        <Kpi label={t('contacts.overview.payments')} value={n(data.paymentsCount)} />
        <Kpi label={t('contacts.overview.totalPaid')} value={n(data.totalPaidAmount)} />
        <Kpi
          label={t('contacts.overview.completedTasks')}
          value={n(data.completedTasksCount)}
          percent={data.completedTasksPercentage}
        />
        <Kpi
          label={t('contacts.overview.overdueTasks')}
          value={n(data.overdueTasksCount)}
          percent={data.overdueTasksPercentage}
          tone="danger"
        />
      </div>
      {/* المتأخرة تتقاطع مع باقي الحالات، فتظهر كمؤشر مستقل فقط وليست جزءاً من الشريط */}
      <Breakdown
        title={t('contacts.overview.tasksTitle', { count: data.tasksCount })}
        total={data.tasksCount}
        items={[
          {
            label: t('contacts.overview.pending'),
            value: data.pendingTasksCount,
            color: 'bg-slate-400',
          },
          {
            label: t('contacts.overview.inProgress'),
            value: data.inProgressTasksCount,
            color: 'bg-sky-500',
          },
          {
            label: t('contacts.overview.completed'),
            value: data.completedTasksCount,
            color: 'bg-teal-600',
          },
        ]}
      />
    </section>
  )
}

function CustomerServiceOverview({ data }: { data: ContactCustomerServiceOverview }) {
  const { t, i18n } = useTranslation()
  const n = (value: number) => value.toLocaleString(i18n.language)
  return (
    <section className="space-y-3" aria-labelledby="cs-overview-title">
      <h3 id="cs-overview-title" className="text-sm font-semibold">
        {t('contacts.overview.customerServiceTitle')}
      </h3>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Kpi label={t('contacts.overview.issues')} value={n(data.issuesCount)} />
        <Kpi
          label={t('contacts.overview.openIssues')}
          value={n(data.openIssuesCount)}
          percent={data.openIssuesPercentage}
          tone="danger"
        />
        <Kpi
          label={t('contacts.overview.resolvedIssues')}
          value={n(data.resolvedIssuesCount + data.closedIssuesCount)}
          percent={data.resolvedIssuesPercentage}
        />
        <Kpi
          label={t('contacts.overview.escalated')}
          value={n(
            data.customerServiceManagerEscalationsCount + data.administrationEscalationsCount,
          )}
          percent={data.escalatedIssuesPercentage}
          tone="danger"
        />
      </div>
      <Breakdown
        title={t('contacts.overview.issuesByStatus')}
        total={data.issuesCount}
        items={[
          {
            label: t('contacts.overview.open'),
            value: data.openIssuesCount,
            color: 'bg-amber-500',
          },
          {
            label: t('contacts.overview.inProgress'),
            value: data.inProgressIssuesCount,
            color: 'bg-sky-500',
          },
          {
            label: t('contacts.overview.resolved'),
            value: data.resolvedIssuesCount,
            color: 'bg-teal-600',
          },
          {
            label: t('contacts.overview.closed'),
            value: data.closedIssuesCount,
            color: 'bg-slate-400',
          },
        ]}
      />
      <Breakdown
        title={t('contacts.overview.escalations')}
        total={data.customerServiceManagerEscalationsCount + data.administrationEscalationsCount}
        items={[
          {
            label: t('contacts.overview.escalatedToCsManager'),
            value: data.customerServiceManagerEscalationsCount,
            color: 'bg-amber-500',
          },
          {
            label: t('contacts.overview.escalatedToAdministration'),
            value: data.administrationEscalationsCount,
            color: 'bg-rose-500',
          },
        ]}
      />
    </section>
  )
}

function Kpi({
  label,
  value,
  percent,
  tone = 'default',
}: {
  label: string
  value: string
  percent?: number
  tone?: 'default' | 'danger'
}) {
  const clamped = percent === undefined ? undefined : Math.max(0, Math.min(100, percent))
  return (
    <div className="rounded-xl border border-border bg-card p-3">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="mt-1 text-2xl font-bold tabular-nums">{value}</p>
      {clamped !== undefined && (
        <div className="mt-2 space-y-1" title={`${percent}%`}>
          <div
            className="h-1.5 overflow-hidden rounded-full bg-muted"
            role="progressbar"
            aria-label={label}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={clamped}
          >
            <div
              className={`h-full rounded-full ${tone === 'danger' ? 'bg-rose-500' : 'bg-teal-600'}`}
              style={{ width: `${clamped}%` }}
            />
          </div>
          <p className="text-xs tabular-nums text-muted-foreground">{percent}%</p>
        </div>
      )}
    </div>
  )
}

/** شريط مكدّس يوضح توزيع العدد الكلي على الحالات، مع مفتاح بالأرقام */
function Breakdown({
  title,
  total,
  items,
}: {
  title: string
  total: number
  items: { label: string; value: number; color: string }[]
}) {
  return (
    <div className="rounded-xl border border-border bg-card p-3">
      <p className="text-xs font-semibold text-muted-foreground">{title}</p>
      <div className="mt-2 flex h-3 overflow-hidden rounded-full bg-muted" aria-hidden="true">
        {total > 0 &&
          items.map((item) =>
            item.value > 0 ? (
              <div
                key={item.label}
                className={item.color}
                style={{ width: `${(item.value / total) * 100}%` }}
                title={`${item.label}: ${item.value}`}
              />
            ) : null,
          )}
      </div>
      <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs">
        {items.map((item) => (
          <li key={item.label} className="flex items-center gap-1.5">
            <span aria-hidden="true" className={`size-2.5 rounded-sm ${item.color}`} />
            <span className="text-muted-foreground">{item.label}</span>
            <span className="font-semibold tabular-nums">{item.value}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}

function TagGroup({ title, tags }: { title: string; tags: { id: string; name: string }[] }) {
  const { t } = useTranslation()
  return (
    <div className="space-y-2">
      <p className="text-xs font-semibold text-muted-foreground">{title}</p>
      {tags.length === 0 ? (
        <p className="text-xs text-muted-foreground">{t('contacts.profile.emptySection')}</p>
      ) : (
        <div className="flex flex-wrap gap-1">
          {tags.map((tag) => (
            <Badge key={tag.id}>{tag.name}</Badge>
          ))}
        </div>
      )}
    </div>
  )
}

function Rows({ children }: { children: ReactNode }) {
  return <ul className="divide-y divide-border">{children}</ul>
}

function Row({
  title,
  description,
  meta,
}: {
  title: ReactNode
  description?: string
  meta?: ReactNode
}) {
  return (
    <li className="grid gap-1 px-4 py-3 text-sm sm:grid-cols-[minmax(0,1fr)_auto] sm:items-start sm:gap-4">
      <div className="min-w-0">
        <p className="font-semibold text-foreground" dir="auto">
          {title}
        </p>
        {description && (
          <p className="mt-0.5 text-xs leading-5 text-muted-foreground" dir="auto">
            {description}
          </p>
        )}
      </div>
      {meta && <div className="flex items-center gap-2 sm:justify-end">{meta}</div>}
    </li>
  )
}

function Empty() {
  const { t } = useTranslation()
  return (
    <p className="px-4 py-10 text-center text-sm text-muted-foreground">
      {t('contacts.profile.emptySection')}
    </p>
  )
}
