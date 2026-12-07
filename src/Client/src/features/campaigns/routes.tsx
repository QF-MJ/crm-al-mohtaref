import type { AppRoute } from '@/types/router'
import { CampaignsPage } from './pages/CampaignsPage'
import { CampaignCreatePage } from './pages/CampaignCreatePage'
import { CampaignDetailPage } from './pages/CampaignDetailPage'
import { CampaignEditPage } from './pages/CampaignEditPage'

export const campaignsRoutes: AppRoute[] = [
  {
    path: 'campaigns',
    element: <CampaignsPage />,
    handle: { capability: 'campaigns.view' },
  },
  {
    // مسار ثابت: React Router يقدّمه على campaigns/:campaignId
    path: 'campaigns/new',
    element: <CampaignCreatePage />,
    handle: { capability: 'campaigns.create' },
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
