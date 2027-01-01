// الواجهة العامة للميزة: فقط ما يحق للميزات الأخرى استيراده
export { tasksRoutes } from './routes'
export type { TaskDetail, TaskId, TaskListItem, TasksPage } from './types'
export type { SelectedCustomer, TaskCreateState } from './pages/TaskCreatePage'
export { AUTO_DISTRIBUTE_MODE } from './pages/TaskCreatePage'
export type { DistributeState } from './components/DistributeTasksForm'
export { useTasks } from './api/tasks.queries'
export { canCreateCustomerTasks, customerTaskTypesFor } from './lib/taskTypes'
export { statusFromName, STATUS_BADGE } from './taskEnums'
export {
  apiDateToInput,
  dayStart,
  formatDate,
  formatDateTime,
  inputToApiDate,
  parseApiDate,
} from './lib/dates'
export type { TaskStatusValue } from './types'
