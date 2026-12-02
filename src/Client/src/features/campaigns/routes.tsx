import type { AppRoute } from '@/types/router'
import { UnavailableRoute } from '@/components/common/UnavailableRoute'
import { CampaignsPage } from './pages/CampaignsPage'
import { CampaignDetailPage } from './pages/CampaignDetailPage'
import { CampaignEditPage } from './pages/CampaignEditPage'

export const campaignsRoutes: AppRoute[] = [
  {
    path: 'campaigns',
    element: <CampaignsPage />,
    handle: { capability: 'campaigns.view' },
  },
  {
    path: 'campaigns/:campaignId',
    element: <CampaignDetailPage />,
    handle: { capability: 'campaigns.view' },
  },
  {
    path: 'campaigns/:campaignId/edit',
    element: <CampaignEditPage />,
    handle: { capability: 'campaigns.manage' },
  },
]

// صفحات لم تُبنَ بعد: تُسجّل في وضع التطوير فقط (انظر app/router/index.tsx)
export const campaignsPreviewRoutes: AppRoute[] = [
  {
    path: 'campaigns/new',
    element: (
      <UnavailableRoute titleKey="campaigns.createTitle" descriptionKey="campaigns.notReady" />
    ),
    handle: { capability: 'campaigns.create' },
  },
]
