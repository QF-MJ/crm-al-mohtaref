import type { AppRoute } from '@/types/router'
import { SubscribeStudentPage } from './pages/SubscribeStudentPage'

export const enrollmentsRoutes: AppRoute[] = [
  {
    path: 'clients/students/:studentId/subscribe',
    element: <SubscribeStudentPage />,
    handle: { capability: 'enrollments.create' },
  },
]
