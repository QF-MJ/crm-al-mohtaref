import type { AppRoute } from '@/types/router'
import { ComingSoonPage } from '@/components/common/ComingSoonPage'
import { paths } from '@/app/router/paths'

// وحدات مطلوبة وستُضاف لاحقاً: كل صفحة تعرض "قريباً" وتُحمّى بقدرة مشتقة من صلاحيات الباك
export const upcomingRoutes: AppRoute[] = [
  {
    path: paths.courses.replace(/^\//, ''),
    element: <ComingSoonPage titleKey="nav.courses" />,
    handle: { capability: 'courses.view' },
  },
  {
    path: paths.students.replace(/^\//, ''),
    element: <ComingSoonPage titleKey="nav.students" />,
    handle: { capability: 'students.view' },
  },
  {
    path: paths.reports.replace(/^\//, ''),
    element: <ComingSoonPage titleKey="nav.reports" />,
    handle: { capability: 'reports.view' },
  },
]
