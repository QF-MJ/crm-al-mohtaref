import { useState, type DragEvent, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { CalendarClock, GripVertical, Loader2, Phone, UserRound } from 'lucide-react'
import type { BadgeVariant } from '@/components/ui/badge'
import { paths } from '@/app/router/paths'
import { describeApiError } from '@/api/errors'
import { cn } from '@/lib/utils'
import { useChangeTaskStatus } from '../api/tasks.queries'
import { STATUS_BADGE, statusFromName } from '../taskEnums'
import { useTaskTypeLabel } from '../hooks/useTaskTypeLabel'
import { TaskStatusBadge } from './TaskLabels'
import { TaskStatusSelect } from './TaskStatusSelect'
import { formatDateTime } from '../lib/dates'
import type { GroupContact, TaskGroup, TaskId, TaskListItem, TaskStatusValue } from '../types'

// ترتيب الأعمدة مثل Jira: المفتوحة أولاً ثم المنتهية
const COLUMNS: TaskStatusValue[] = ['Pending', 'InProgress', 'OnHold', 'Completed', 'Cancelled']

interface BoardCard {
  id: TaskId
  title: string
  status: TaskStatusValue | undefined
  statusName: string
  typeName?: string
  endTime?: string
  assignee?: string
  contacts?: GroupContact[]
}

interface Lane {
  key: string
  title: string
  /** رابط المهمة الأم (للمسارات المجمّعة) */
  parentId?: TaskId
  /** منفذ المهمة الأم وحالتها */
  parentAssignee?: string
  parentStatusName?: string
  cards: BoardCard[]
}

const DRAG_TYPE = 'application/x-crm-task'

const STATUS_DOT: Record<BadgeVariant, string> = {
  neutral: 'bg-slate-400',
  success: 'bg-teal-600',
  danger: 'bg-rose-500',
  warning: 'bg-amber-500',
  info: 'bg-sky-500',
}

/**
 * لوحة المهام مثل Jira: أعمدة حسب الحالة، وصفوف (swimlanes):
 * صف "المهام" للمهام العادية، وصف لكل مهمة أم تظهر داخله مهامها الفرعية.
 * السحب والإفلات (أو القائمة داخل البطاقة) يغيّر الحالة عبر useChangeTaskStatus.
 */
export function TaskBoard({
  tasks,
  groups,
  canChangeStatus,
  showAssignee,
}: {
  tasks: TaskListItem[]
  groups: Array<[TaskId, TaskGroup]>
  canChangeStatus: boolean
  showAssignee: boolean
}) {
  const { t, i18n } = useTranslation()
  const typeLabel = useTaskTypeLabel()
  const changeStatus = useChangeTaskStatus()
  // نقل متفائل: البطاقة تنتقل فوراً، وتعود لمكانها إن رفض الخادم
  const [moved, setMoved] = useState<Record<TaskId, TaskStatusValue>>({})
  const [pendingId, setPendingId] = useState<TaskId | null>(null)
  const [dragOver, setDragOver] = useState<string | null>(null)

  const lanes: Lane[] = [
    {
      key: 'tasks',
      title: t('tasks.boardTasksLane'),
      cards: tasks.map((task) => ({
        id: task.id,
        title: task.title,
        status: statusFromName(task.statusName),
        statusName: task.statusName,
        typeName: task.typeName,
        endTime: task.endTime,
        assignee: showAssignee ? task.assignedToUserFullName : undefined,
      })),
    },
    ...groups.map(([parentId, group]) => ({
      key: parentId,
      parentId,
      title: group.title,
      parentAssignee: group.assignedToUserFullName,
      parentStatusName: group.statusName,
      cards: group.subTasks.map((subTask, index) => ({
        id: subTask.id,
        title: t('tasks.subTaskNumber', { number: index + 1 }),
        status: statusFromName(subTask.statusName),
        statusName: subTask.statusName,
        contacts: subTask.contacts,
      })),
    })),
  ].filter((lane) => lane.cards.length > 0)

  const statusOf = (card: BoardCard) => moved[card.id] ?? card.status

  const move = (card: BoardCard, status: TaskStatusValue) => {
    if (statusOf(card) === status) return
    const previous = moved[card.id]
    setMoved((current) => ({ ...current, [card.id]: status }))
    setPendingId(card.id)
    changeStatus.mutate(
      { id: card.id, status },
      {
        onSuccess: () =>
          toast.success(
            t('tasks.statusChangedTo', { title: card.title, status: t(`tasks.status.${status}`) }),
          ),
        onError: (error) => {
          setMoved((current) => {
            const next = { ...current }
            if (previous) next[card.id] = previous
            else delete next[card.id]
            return next
          })
          toast.error(describeApiError(error, t))
        },
        onSettled: () => setPendingId(null),
      },
    )
  }

  const onDrop = (event: DragEvent, lane: Lane, status: TaskStatusValue) => {
    event.preventDefault()
    setDragOver(null)
    const id = event.dataTransfer.getData(DRAG_TYPE)
    // نسمح بالإفلات داخل نفس الصف فقط حتى لا تختلط المهام الفرعية بين المهام الأم
    const card = lane.cards.find((item) => item.id === id)
    if (card) move(card, status)
  }

  const counts = COLUMNS.map(
    (status) =>
      lanes.flatMap((lane) => lane.cards).filter((card) => statusOf(card) === status).length,
  )

  return (
    <div className="overflow-x-auto">
      <div className="min-w-[980px] p-3 sm:p-4">
        {canChangeStatus && (
          <p className="mb-3 text-xs text-muted-foreground">{t('tasks.boardHint')}</p>
        )}
        <div className="grid grid-cols-5 gap-2.5">
          {COLUMNS.map((status, index) => (
            <div
              key={status}
              className="flex items-center gap-2 border-b border-border px-1 pb-2 text-[13px] font-semibold text-foreground"
            >
              <span
                aria-hidden="true"
                className={cn('size-2 shrink-0 rounded-full', STATUS_DOT[STATUS_BADGE[status]])}
              />
              <span className="truncate">{t(`tasks.status.${status}`)}</span>
              <span className="text-xs font-normal tabular-nums text-muted-foreground">
                {counts[index]}
              </span>
            </div>
          ))}
        </div>

        <div className="mt-3 space-y-4">
          {lanes.map((lane) => (
            <section key={lane.key} aria-label={lane.title}>
              <LaneHeader lane={lane} canChangeStatus={canChangeStatus} />
              <div className="grid grid-cols-5 gap-2.5">
                {COLUMNS.map((status) => {
                  const cellKey = `${lane.key}:${status}`
                  const cards = lane.cards.filter((card) => statusOf(card) === status)
                  return (
                    <div
                      key={status}
                      onDragOver={(event) => {
                        if (!canChangeStatus) return
                        event.preventDefault()
                        if (dragOver !== cellKey) setDragOver(cellKey)
                      }}
                      onDragLeave={() =>
                        setDragOver((current) => (current === cellKey ? null : current))
                      }
                      onDrop={(event) => onDrop(event, lane, status)}
                      className={cn(
                        'min-h-20 space-y-1.5 rounded-lg border border-dashed border-transparent bg-muted/60 p-1.5 transition-colors',
                        dragOver === cellKey && 'border-primary/50 bg-primary/5',
                      )}
                    >
                      {cards.map((card) => (
                        <Card
                          key={card.id}
                          card={card}
                          draggable={canChangeStatus && pendingId !== card.id}
                          pending={pendingId === card.id}
                          typeLabel={card.typeName ? typeLabel(card.typeName) : undefined}
                          endTime={
                            card.endTime ? formatDateTime(card.endTime, i18n.language) : undefined
                          }
                        />
                      ))}
                    </div>
                  )
                })}
              </div>
            </section>
          ))}
        </div>
      </div>
    </div>
  )
}

function LaneHeader({ lane, canChangeStatus }: { lane: Lane; canChangeStatus: boolean }) {
  const { t } = useTranslation()
  return (
    <div className="mb-2 flex items-center gap-2 px-1">
      {lane.parentId ? (
        <Link
          to={paths.task(lane.parentId)}
          className="truncate text-[13px] font-semibold text-foreground hover:text-primary hover:underline"
          dir="auto"
        >
          {lane.title?.trim() || t('tasks.untitled')}
        </Link>
      ) : (
        <h3 className="text-[13px] font-semibold text-foreground">{lane.title}</h3>
      )}
      <span className="text-xs tabular-nums text-muted-foreground">{lane.cards.length}</span>
      {lane.parentStatusName &&
        (canChangeStatus && lane.parentId ? (
          // حالة المهمة الأم تتغير من هنا مباشرة أثناء متابعة مهامها الفرعية
          <TaskStatusSelect
            taskId={lane.parentId}
            taskTitle={lane.title}
            statusName={lane.parentStatusName}
          />
        ) : (
          <TaskStatusBadge statusName={lane.parentStatusName} />
        ))}
      {lane.parentAssignee && (
        <span className="flex items-center gap-1 text-xs text-slate-500" dir="auto">
          <UserRound aria-hidden="true" className="size-3" />
          {lane.parentAssignee}
        </span>
      )}
    </div>
  )
}

function Card({
  card,
  draggable,
  pending,
  typeLabel,
  endTime,
}: {
  card: BoardCard
  draggable: boolean
  pending: boolean
  typeLabel?: string
  endTime?: string
}) {
  const { t } = useTranslation()
  return (
    <article
      draggable={draggable}
      onDragStart={(event) => {
        event.dataTransfer.setData(DRAG_TYPE, card.id)
        event.dataTransfer.effectAllowed = 'move'
      }}
      data-task-card={card.id}
      className={cn(
        'rounded-md border border-border bg-card p-2.5 text-xs transition-colors hover:border-input',
        draggable && 'cursor-grab active:cursor-grabbing',
        pending && 'opacity-60',
      )}
    >
      <div className="flex items-start gap-1.5">
        {draggable && (
          <GripVertical aria-hidden="true" className="mt-0.5 size-3.5 shrink-0 text-slate-300" />
        )}
        <Link
          to={paths.task(card.id)}
          className="min-w-0 flex-1 text-[13px] font-semibold leading-5 text-foreground hover:text-primary hover:underline"
          dir="auto"
          draggable={false}
        >
          {card.title?.trim() || t('tasks.untitled')}
        </Link>
        {pending && <Loader2 aria-hidden="true" className="size-3.5 animate-spin text-slate-400" />}
      </div>

      <div className="mt-1.5 space-y-0.5 text-[11px] leading-5 text-muted-foreground">
        {typeLabel && <Meta>{typeLabel}</Meta>}
        {endTime && (
          <Meta icon={<CalendarClock aria-hidden="true" className="size-3" />}>{endTime}</Meta>
        )}
        {card.assignee && (
          <Meta icon={<UserRound aria-hidden="true" className="size-3" />}>
            <span dir="auto">{card.assignee}</span>
          </Meta>
        )}
        {card.contacts?.map((contact) => (
          <Meta key={contact.id} icon={<Phone aria-hidden="true" className="size-3" />}>
            <span dir="auto" className="truncate">
              {contact.fullName}
            </span>
            <span dir="ltr" className="ms-1 text-slate-400">
              {contact.phoneNumber}
            </span>
          </Meta>
        ))}
      </div>
    </article>
  )
}

function Meta({ icon, children }: { icon?: ReactNode; children: ReactNode }) {
  return (
    <p className="flex min-w-0 items-center gap-1 truncate">
      {icon}
      {children}
    </p>
  )
}
