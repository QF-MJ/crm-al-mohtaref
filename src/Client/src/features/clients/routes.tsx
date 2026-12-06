import type { AppRoute } from '@/types/router'
import { UnavailableRoute } from '@/components/common/UnavailableRoute'
import { ContactsPage } from './pages/ContactsPage'
import { ImportCustomersPage } from './importer/pages/ImportCustomersPage'

export const clientsRoutes: AppRoute[] = [
  {
    path: 'clients',
    element: <ContactsPage />,
    handle: { capability: 'contacts.view' },
  },
  {
    path: 'clients/import',
    element: <ImportCustomersPage />,
    handle: { capability: 'contacts.import' },
  },
]

// صفحات لم تُطلق في الباك بعد: تُسجّل في وضع التطوير فقط (انظر app/router/index.tsx)
export const clientsPreviewRoutes: AppRoute[] = [
  {
    path: 'clients/:clientId',
    element: (
      <UnavailableRoute
        titleKey="contacts.profileTitle"
        descriptionKey="contacts.profileUnavailable"
      />
    ),
    handle: { capability: 'modules.preview' },
  },
]
