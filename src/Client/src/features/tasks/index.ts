// الواجهة العامة للميزة: فقط ما يحق للميزات الأخرى استيراده
export { tasksRoutes } from './routes'
export type { TaskDetail, TaskId, TaskListItem, TasksPage } from './types'
export type { SelectedCustomer, TaskCreateState } from './pages/TaskCreatePage'
export { useTasks } from './api/tasks.queries'
export { statusFromName, STATUS_BADGE } from './taskEnums'
export { dayStart, parseApiDate } from './lib/dates'
export type { TaskStatusValue } from './types'
export { LEAD_STATUSES, leadStatusLabel, type LeadStatusValue } from './leadStatuses'
