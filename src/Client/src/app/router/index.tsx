import { createBrowserRouter, type RouteObject } from 'react-router-dom'
import { AuthLayout } from '@/layouts/AuthLayout'
import { AppLayout } from '@/layouts/AppLayout/AppLayout'
import type { AppRoute } from '@/types/router'
// الاستيراد من index.ts للميزة فقط (قاعدة الحدود)
import { authRoutes, LoginPage } from '@/features/auth'
import { usersRoutes } from '@/features/users'
import { clientsPreviewRoutes, clientsRoutes } from '@/features/clients'
import { enrollmentsRoutes } from '@/features/enrollments'
import { communicationsRoutes } from '@/features/communications'
import { campaignsRoutes } from '@/features/campaigns'
import { coursesRoutes } from '@/features/courses'
import { sheetsRoutes } from '@/features/sheets'
import { tasksRoutes } from '@/features/tasks'
import { upcomingRoutes } from '@/features/upcoming'
import { academicRoutes } from '@/features/academic'
import { issuesRoutes } from '@/features/issues'
import { RequireAuth } from './guards/RequireAuth'
import { RequirePermission } from './guards/RequirePermission'
import { DashboardPage } from './pages/DashboardPage'
import { ForbiddenPage } from './pages/ForbiddenPage'
import { NotFoundPage } from './pages/NotFoundPage'
import { paths } from './paths'

// تُسجّل في وضع التطوير فقط ولا تدخل نسخة الإنتاج، حتى لا تظهر للعميل.
const previewRoutes: AppRoute[] = [
  ...clientsPreviewRoutes,
  ...academicRoutes,
  ...issuesRoutes,
  ...communicationsRoutes,
  ...authRoutes,
]

// أضف مسارات الميزة الجديدة هنا (سطر واحد لكل ميزة)
const featureRoutes: AppRoute[] = [
  ...usersRoutes,
  ...clientsRoutes,
  ...enrollmentsRoutes,
  ...tasksRoutes,
  ...campaignsRoutes,
  ...coursesRoutes,
  ...sheetsRoutes,
  ...upcomingRoutes,
  ...(import.meta.env.DEV ? previewRoutes : []),
]

// يغلّف كل راوت له قدرة بالحارس تلقائياً، فلا ifs متفرقة بالصفحات
function protect(routes: AppRoute[]): RouteObject[] {
  return routes.map((route) => {
    const capability = route.handle?.capability
    if (!capability) return route
    return {
      ...route,
      element: <RequirePermission capability={capability}>{route.element}</RequirePermission>,
    } as RouteObject
  })
}

export const router = createBrowserRouter([
  { element: <AuthLayout />, children: [{ path: paths.login, element: <LoginPage /> }] },
  {
    element: <RequireAuth />,
    children: [
      {
        element: <AppLayout />,
        children: [
          { index: true, element: <DashboardPage /> },
          { path: paths.forbidden.replace(/^\//, ''), element: <ForbiddenPage /> },
          ...protect(featureRoutes),
        ],
      },
    ],
  },
  { path: '*', element: <NotFoundPage /> },
])
