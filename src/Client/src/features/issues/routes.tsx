import type { AppRoute } from '@/types/router'
import { IssuesPage } from './pages/IssuesPage'
import { IssueCreatePage } from './pages/IssueCreatePage'
import { IssueDetailPage } from './pages/IssueDetailPage'
import { IssueEditPage } from './pages/IssueEditPage'

// صلاحية التعديل لكل مشكلة (المنشئ أو المدير) تُفحص داخل IssueEditPage
export const issuesRoutes: AppRoute[] = [
  {
    path: 'issues',
    element: <IssuesPage />,
    handle: { capability: 'issues.view' },
  },
  {
    // مسار ثابت: React Router يقدّمه على issues/:issueId
    path: 'issues/new',
    element: <IssueCreatePage />,
    handle: { capability: 'issues.create' },
  },
  {
    path: 'issues/:issueId',
    element: <IssueDetailPage />,
    handle: { capability: 'issues.view' },
  },
  {
    path: 'issues/:issueId/edit',
    element: <IssueEditPage />,
    handle: { capability: 'issues.view' },
  },
]
