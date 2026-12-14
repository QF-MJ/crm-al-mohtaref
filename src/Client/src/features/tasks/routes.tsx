import type { AppRoute } from '@/types/router'
import { TaskCreatePage } from './pages/TaskCreatePage'
import { TaskDetailPage } from './pages/TaskDetailPage'
import { TaskEditPage } from './pages/TaskEditPage'
import { TasksPage } from './pages/TasksPage'

// الحارس يمنع تحميل الصفحة وإرسال أي طلب لمن لا يملك القدرة أصلاً (مثلاً موظف يفتح /tasks/new).
// صلاحية عرض/تعديل مهمة بعينها تُحسم لكل مهمة (المنشئ/المنفذ/مدير قسمه/مدير الإدارة)،
// ولا يمكن معرفتها قبل جلب المهمة، فتعرض الصفحة "غير مصرح" إذا رد الباك بـ 403.
export const tasksRoutes: AppRoute[] = [
  {
    path: 'tasks',
    element: <TasksPage />,
    handle: { capability: 'tasks.view' },
  },
  {
    // مسار ثابت يُقدَّم على tasks/:taskId. الأنواع المسموحة تُحسب داخل الصفحة حسب القسم
    path: 'tasks/new',
    element: <TaskCreatePage />,
    handle: { capability: 'tasks.create' },
  },
  {
    path: 'tasks/:taskId',
    element: <TaskDetailPage />,
    handle: { capability: 'tasks.view' },
  },
  {
    path: 'tasks/:taskId/edit',
    element: <TaskEditPage />,
    handle: { capability: 'tasks.update' },
  },
]
