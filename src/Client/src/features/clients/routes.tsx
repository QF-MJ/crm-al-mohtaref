import type { AppRoute } from '@/types/router'
import { ContactsPage } from './pages/ContactsPage'
import { CustomerProfilePage } from './pages/CustomerProfilePage'
import { CustomerEditPage } from './pages/CustomerEditPage'
import { ImportCustomersPage } from './importer/pages/ImportCustomersPage'

export const clientsRoutes: AppRoute[] = [
  {
    path: 'clients',
    element: <ContactsPage />,
    handle: { capability: 'contacts.view' },
  },
  {
    // الملف الموحد يُفتح بمعرّف الطالب لأن GET /api/contacts/by-student/{studentId}
    path: 'clients/students/:studentId',
    element: <CustomerProfilePage />,
    handle: { capability: 'contacts.profile' },
  },
  {
    // الملف الموحد بمعرّف جهة الاتصال (GET /api/contacts/profile?ContactId=...)
    path: 'clients/contacts/:contactId',
    element: <CustomerProfilePage />,
    handle: { capability: 'contacts.profile' },
  },
  {
    // تعديل بيانات جهة التواصل انطلاقاً من الطالب المفتوح
    path: 'clients/students/:studentId/edit',
    element: <CustomerEditPage />,
    handle: { capability: 'contacts.edit' },
  },
  {
    path: 'clients/import',
    element: <ImportCustomersPage />,
    handle: { capability: 'contacts.import' },
  },
]

// صفحات لم تُطلق في الباك بعد: تُسجّل في وضع التطوير فقط (انظر app/router/index.tsx).
// الاستيراد والملف الموحد صارا صفحات حقيقية أعلاه، فلا يبقى هنا شيء حالياً.
export const clientsPreviewRoutes: AppRoute[] = []
