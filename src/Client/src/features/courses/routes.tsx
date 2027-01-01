import type { AppRoute } from '@/types/router'
import { CoursesPage } from './pages/CoursesPage'
import { CourseCreatePage } from './pages/CourseCreatePage'
import { CourseDetailPage } from './pages/CourseDetailPage'
import { CourseEditPage } from './pages/CourseEditPage'

export const coursesRoutes: AppRoute[] = [
  {
    path: 'courses',
    element: <CoursesPage />,
    handle: { capability: 'courses.view' },
  },
  {
    // مسار ثابت: React Router يقدّمه على courses/:courseId
    path: 'courses/new',
    element: <CourseCreatePage />,
    handle: { capability: 'courses.manage' },
  },
  {
    path: 'courses/:courseId',
    element: <CourseDetailPage />,
    handle: { capability: 'courses.view' },
  },
  {
    path: 'courses/:courseId/edit',
    element: <CourseEditPage />,
    handle: { capability: 'courses.manage' },
  },
]
