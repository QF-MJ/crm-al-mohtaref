import { useState, type ReactNode } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { ArrowRight, Info, ListTree, Pencil, RefreshCw, Users } from 'lucide-react'
import { Button, buttonVariants } from '@/components/ui/button'
import { Select } from '@/components/ui/select'
import { PageHeader } from '@/components/common/PageHeader'
import { ErrorState } from '@/components/common/ErrorState'
import { paths } from '@/app/router/paths'
import { ForbiddenPage } from '@/app/router/pages/ForbiddenPage'
import { describeApiError, toApiError } from '@/api/errors'
import { useAccess } from '@/permissions/useAccess'
import { useAuthStore } from '@/stores/auth.store'
import { useManagedUsers } from '@/features/lookups'
import { useChangeTaskStatus, useTask } from '../api/tasks.queries'
import { TASK_STATUSES, statusFromName } from '../taskEnums'
import { TaskStatusBadge } from '../components/TaskLabels'
import { TaskStatusSelect } from '../components/TaskStatusSelect'
import { useTaskTypeLabel } from '../hooks/useTaskTypeLabel'
import { TaskContactsList } from '../components/TaskContactsList'
import { DeleteTaskButton } from '../components/DeleteTaskDialog'
import {
  canChangeLeadStatus,
  canChangeTaskStatus,
  canEditTask,
  canOpenUser,
} from '../lib/taskAccess'
import { formatDateTime } from '../lib/dates'
import type { TaskDetail, TaskStatusValue, TaskUser } from '../types'

export function TaskDetailPage() {
  const { t, i18n } = useTranslation()
  const { taskId } = useParams<{ taskId: string }>()
  const access = useAccess()
  const userId = useAuthStore((state) => state.user?.id)
  const taskQuery = useTask(taskId)
  const managedUsersQuery = useManagedUsers(userId, access.isManager)
  const typeLabel = useTaskTypeLabel()

  if (taskQuery.isLoading) {
    return (
      <section className="space-y-4">
        <PageHeader
          backTo={paths.tasks}
          breadcrumb={t('tasks.detailBreadcrumb')}
          title={t('tasks.detailTitle')}
        />
        <div
          className="space-y-3 rounded-2xl border border-slate-200 bg-white p-6"
          aria-busy="true"
        >
          {Array.from({ length: 5 }, (_, index) => (
            <div key={index} className="h-10 animate-pulse rounded-lg bg-slate-100" />
          ))}
        </div>
      </section>
    )
  }

  // المهمة موجودة لكن لا يحق للمستخدم عرضها: نفس صفحة "غير مصرح" بدل رسالة خطأ عامة
  if (taskQuery.isError && toApiError(taskQuery.error).status === 403) {
    return <ForbiddenPage />
  }

  if (!taskId || taskQuery.isError || !taskQuery.data) {
    return (
      <section className="space-y-5">
        <PageHeader
          backTo={paths.tasks}
          breadcrumb={t('tasks.detailBreadcrumb')}
          title={t('tasks.detailTitle')}
        />
        <div className="rounded-2xl border border-slate-200 bg-white">
          <ErrorState
            error={taskQuery.error ?? { status: 404, message: t('tasks.notFound') }}
            onRetry={taskId ? () => void taskQuery.refetch() : undefined}
          />
        </div>
        <BackLink />
      </section>
    )
  }

  const task = taskQuery.data
  const canEdit = canEditTask(task, access, userId, managedUsersQuery.data)
  const canChangeStatus = canChangeTaskStatus(task, access, userId, managedUsersQuery.data)
  const canDelete = access.can('tasks.delete')
  const canChangeLead = canChangeLeadStatus(task, access, userId)
  // حالة التواصل: مدير الإدارة ومدير/موظف المبيعات، بلا شرط إسناد في الباك
  const canChangeContact = access.can('leads.updateStatus')
  const locale = i18n.language
  const userLink = (user: TaskUser | undefined) => (
    <UserName
      user={user}
      linkable={canOpenUser(user?.id, access, userId, managedUsersQuery.data)}
    />
  )
  const statusCard = <StatusCard task={task} canChange={canChangeStatus} />

  return (
    <section className="space-y-5">
      <PageHeader
        backTo={paths.tasks}
        breadcrumb={t('tasks.detailBreadcrumb')}
        title={task.title?.trim() || t('tasks.untitled')}
        description={t('tasks.detailSubtitle', {
          type: typeLabel(task.typeName),
          assignee: task.assignedToUser?.name ?? '—',
        })}
        actions={
          canEdit || canDelete ? (
            <div className="flex flex-wrap items-center gap-2">
              {canEdit && (
                <Link to={paths.taskEdit(task.id)} className={buttonVariants()}>
                  <Pencil aria-hidden="true" />
                  {t('tasks.edit')}
                </Link>
              )}
              {canDelete && <DeleteTaskButton task={task} />}
            </div>
          ) : null
        }
      />

      <div className="grid items-start gap-4 lg:grid-cols-[19rem_minmax(0,1fr)]">
        <aside className="space-y-4">
          <section className="overflow-hidden rounded-xl border border-border bg-card shadow-sm">
            <h2 className="border-b border-border px-4 py-3 text-sm font-semibold text-foreground">
              {t('shell.details')}
            </h2>
            <dl className="space-y-3 p-4">
              <SummaryItem label={t('tasks.statusLabel')}>
                <TaskStatusBadge statusName={task.statusName} />
              </SummaryItem>
              <SummaryItem label={t('tasks.assignee')}>{userLink(task.assignedToUser)}</SummaryItem>
              <SummaryItem label={t('tasks.startTime')}>
                {formatDateTime(task.startTime, locale)}
              </SummaryItem>
              <SummaryItem label={t('tasks.endTime')}>
                {formatDateTime(task.endTime, locale)}
              </SummaryItem>
              <SummaryItem label={t('tasks.typeLabel')}>{typeLabel(task.typeName)}</SummaryItem>
              <SummaryItem label={t('tasks.createdBy')}>{userLink(task.createdByUser)}</SummaryItem>
              {task.parentTask && (
                <SummaryItem label={t('tasks.parentTask')}>
                  <Link
                    to={paths.task(task.parentTask.id)}
                    className="text-primary hover:underline"
                    dir="auto"
                  >
                    {task.parentTask.title}
                  </Link>
                  <span className="ms-2 text-xs text-muted-foreground">
                    ({typeLabel(task.parentTask.typeName)})
                  </span>
                </SummaryItem>
              )}
            </dl>
          </section>
          {statusCard}
        </aside>

        <div className="min-w-0 space-y-4">
          <Card icon={Info} title={t('tasks.description')}>
            <p className="whitespace-pre-line text-sm leading-7 text-foreground/85" dir="auto">
              {task.description?.trim() || t('tasks.noDescription')}
            </p>
          </Card>

          {task.contacts && (
            <Card
              icon={Users}
              title={t('tasks.contactsCard')}
              description={t('tasks.contactsCardHint')}
            >
              <TaskContactsList
                contacts={task.contacts}
                canChangeLeadStatus={canChangeLead}
                canChangeContactStatus={canChangeContact}
              />
            </Card>
          )}

          {task.subTasks && (
            <Card
              icon={ListTree}
              title={t('tasks.subTasksCard')}
              description={t('tasks.subTaskCount', { count: task.subTasks.length })}
            >
              {task.subTasks.length === 0 ? (
                <p className="text-sm text-muted-foreground">{t('tasks.noSubTasks')}</p>
              ) : (
                <ul className="max-h-[36rem] space-y-2.5 overflow-y-auto pe-1">
                  {task.subTasks.map((subTask, index) => (
                    <li key={subTask.id} className="rounded-md border border-border p-3">
                      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                        <Link
                          to={paths.task(subTask.id)}
                          className="text-sm font-semibold text-foreground hover:text-primary hover:underline"
                        >
                          {t('tasks.subTaskNumber', { number: index + 1 })}
                        </Link>
                        {/* حالة كل مهمة فرعية تتغير من هنا مباشرة؛ الفرعية تتبع منفذ المهمة الأم */}
                        {canChangeStatus ? (
                          <TaskStatusSelect
                            taskId={subTask.id}
                            taskTitle={t('tasks.subTaskNumber', { number: index + 1 })}
                            statusName={subTask.statusName}
                          />
                        ) : (
                          <TaskStatusBadge statusName={subTask.statusName} />
                        )}
                      </div>
                      <TaskContactsList
                        contacts={subTask.contacts}
                        canChangeLeadStatus={canChangeLead}
                        canChangeContactStatus={canChangeContact}
                      />
                    </li>
                  ))}
                </ul>
              )}
            </Card>
          )}
        </div>
      </div>

      <BackLink />
    </section>
  )
}

// تغيير الحالة (TM-02) عبر PATCH /tasks/{id}/status: الحالة وحدها دون إعادة إرسال باقي الحقول.
// الباك يسمح للمنفذ نفسه ولمدير الإدارة ولمدير قسم المنفذ (canChangeTaskStatus).
function StatusCard({ task, canChange }: { task: TaskDetail; canChange: boolean }) {
  const { t } = useTranslation()
  const currentStatus = statusFromName(task.statusName)
  const [status, setStatus] = useState<TaskStatusValue | ''>(currentStatus ?? '')
  const updateMutation = useChangeTaskStatus()

  const statusOptions = TASK_STATUSES.map((item) => ({
    value: item.value,
    label: t(`tasks.status.${item.value}`),
  }))

  const save = () => {
    if (!status || status === currentStatus) return
    updateMutation.mutate(
      { id: task.id, status },
      {
        onSuccess: () => toast.success(t('tasks.statusUpdated')),
        onError: (error) => toast.error(describeApiError(error, t)),
      },
    )
  }

  return (
    <Card icon={RefreshCw} title={t('tasks.statusCard')} description={t('tasks.statusCardHint')}>
      <div className="space-y-4">
        <div className="flex items-center justify-between gap-2 text-sm">
          <span className="text-slate-500">{t('tasks.currentStatus')}</span>
          <TaskStatusBadge statusName={task.statusName} />
        </div>
        {canChange ? (
          <>
            <label className="block space-y-1.5 text-xs font-medium text-slate-500">
              <span>{t('tasks.newStatus')}</span>
              <Select
                value={status}
                onValueChange={(value) => setStatus(value as TaskStatusValue)}
                options={statusOptions}
              />
            </label>
            <Button
              type="button"
              size="sm"
              onClick={save}
              disabled={!status || status === currentStatus || updateMutation.isPending}
            >
              {updateMutation.isPending ? t('tasks.saving') : t('tasks.saveStatus')}
            </Button>
          </>
        ) : (
          <p className="rounded-xl bg-amber-50 px-3 py-2 text-xs leading-6 text-amber-800">
            {t('tasks.statusReadOnly')}
          </p>
        )}
      </div>
    </Card>
  )
}

function Card({
  icon: Icon,
  title,
  description,
  children,
}: {
  icon: typeof Info
  title: string
  description?: string
  children: ReactNode
}) {
  return (
    <section className="overflow-hidden rounded-xl border border-border bg-card shadow-sm">
      <header className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5 border-b border-border px-4 py-3">
        <h2 className="flex items-center gap-2 text-sm font-semibold text-foreground">
          <Icon aria-hidden="true" className="size-4 text-muted-foreground" />
          {title}
        </h2>
        {description && <p className="text-xs text-muted-foreground">{description}</p>}
      </header>
      <div className="p-4">{children}</div>
    </section>
  )
}

/** اسم الموظف: رابط لصفحته لمن يحق له عرضها، ونص عادي لغيره (بلا مؤشر انتقال) */
function UserName({ user, linkable }: { user: TaskUser | undefined; linkable: boolean }) {
  if (!user?.name) return <span>—</span>
  if (!linkable) return <span dir="auto">{user.name}</span>
  return (
    <Link to={paths.user(user.id)} className="text-primary hover:underline" dir="auto">
      {user.name}
    </Link>
  )
}

function SummaryItem({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="space-y-0.5">
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="text-sm font-medium text-foreground">{children}</dd>
    </div>
  )
}

function BackLink() {
  const { t } = useTranslation()
  return (
    <Link
      to={paths.tasks}
      className="inline-flex items-center gap-2 text-sm font-medium text-primary hover:underline"
    >
      <ArrowRight aria-hidden="true" className="size-4 rtl:rotate-0 ltr:rotate-180" />
      {t('tasks.backToList')}
    </Link>
  )
}
