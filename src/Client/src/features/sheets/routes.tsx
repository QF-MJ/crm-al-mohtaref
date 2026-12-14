import type { AppRoute } from '@/types/router'
import { SheetDetailPage } from './pages/SheetDetailPage'

export const sheetsRoutes: AppRoute[] = [
  {
    // شيتات الحملة: GET /api/sheets/{id} وتعديل الأسئلة لمدير التسويق أو الإدارة فقط
    path: 'campaigns/:campaignId/sheets/:sheetId',
    element: <SheetDetailPage />,
    handle: { capability: 'campaigns.manage' },
  },
]
