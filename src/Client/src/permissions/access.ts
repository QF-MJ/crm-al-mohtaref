// نموذج الصلاحيات مطابق لما يفرضه الباك فعلياً:
// المستخدم يملك أزواج (قسم + دور)، والقرار يتخذ من هذه الأزواج نفسها
// كما في AuthorizePermisionsAttribute و GetUsersQueryHandler و GetContactsQuery.
//
// لا نخترع أدواراً إضافية: أسماء الأقسام والأدوار أدناه يجب أن تطابق
// SeedRules.Lookups في الباك حرفياً.

export const DEPARTMENT = {
  administration: 'الإدارة',
  sales: 'المبيعات',
  marketing: 'التسويق',
  customerService: 'خدمة العملاء',
  academic: 'التوجيه الأكاديمي',
} as const

export const ROLE = {
  employee: 'موظف',
  manager: 'مدير',
} as const

export type DepartmentName = (typeof DEPARTMENT)[keyof typeof DEPARTMENT]
export type RoleName = (typeof ROLE)[keyof typeof ROLE]

// شكل PermissionDto في رد تسجيل الدخول / تفاصيل المستخدم (id = Guid)
export interface PermissionPair {
  id: string
  departmentName: string
  roleName: string
}

// قدرات الواجهة. كل قدرة مربوطة بقاعدة موجودة في الباك وليست تخمينية.
export type Capability =
  // بيانات الحساب الشخصي: GET /api/users/{id} مسموح لصاحب الحساب وللمدراء
  | 'account.view'
  // GET /api/users: أي مدير في أي قسم (والباك يقصر النطاق على قسمه)
  | 'users.view'
  // POST /api/users و PUT /api/users/{id}: مدير الإدارة فقط
  | 'users.create'
  | 'users.update'
  // POST /api/auth/reset-password: مدير الإدارة فقط (ResetPasswordCommand)
  | 'users.resetPassword'
  // GET /api/contacts: مدير الإدارة أو مدير المبيعات فقط
  | 'contacts.view'
  | 'contacts.filter'
  // PUT /api/contacts/{id}: الباك يسمح لمدراء كل الأقسام ولموظفي المبيعات والتسويق
  // والتوجيه وخدمة العملاء، لكن صفحة التعديل تقرأ الملف الموحد (الاسم والهاتف والوسوم)
  // وتُفتح من قائمة العملاء؛ فنقصرها على من يملك الثلاثة معاً: مدير الإدارة ومدير المبيعات.
  // (إرسال الطلب دون قراءة الوسوم الحالية يمسحها، لأن الباك يزامن tagIds كما هي)
  | 'contacts.edit'
  // استيراد العملاء: مدير الإدارة أو مدير المبيعات (IN-02)
  | 'contacts.import'
  // المهام: كل مدير قسم (والإدارة ضمنهم)
  | 'tasks.view'
  // الحملات الإعلانية: مدير الإدارة ومدير التسويق (من يدير الحملات يجب أن يراها)
  | 'campaigns.view'
  // POST /api/campaigns: مدير التسويق أو مدير الإدارة (CreateCampaignCommand)
  | 'campaigns.create'
  // PUT /api/campaigns/{id}: مدير التسويق أو مدير الإدارة (UpdateCampaignCommand)
  | 'campaigns.manage'
  // PATCH /api/campaigns/{id}/status: مدير الإدارة فقط (UpdateCampaignStatusCommand)
  | 'campaigns.changeStatus'
  // وحدات لم تُطلق في الباك بعد: تبقى صفحاتها التوضيحية متاحة بدل 403
  | 'modules.preview'

export interface Access {
  pairs: PermissionPair[]
  departments: string[]
  managerDepartments: string[]
  isAdmin: boolean
  isManager: boolean
  inAdministration: boolean
  can: (capability: Capability) => boolean
}

const normalize = (value: string) => value.trim().replace(/\s+/g, ' ')

const isManagerPair = (pair: PermissionPair) => normalize(pair.roleName) === ROLE.manager

const isPairOf = (pair: PermissionPair, department: string) =>
  normalize(pair.departmentName) === department

const unique = (values: string[]) => [...new Set(values.filter(Boolean))]

export function buildAccess(pairs: readonly PermissionPair[]): Access {
  const list = [...pairs]
  const departments = unique(list.map((pair) => normalize(pair.departmentName)))
  const managerDepartments = unique(
    list.filter(isManagerPair).map((pair) => normalize(pair.departmentName)),
  )

  const isAdmin = list.some(
    (pair) => isPairOf(pair, DEPARTMENT.administration) && isManagerPair(pair),
  )
  const isManager = managerDepartments.length > 0
  const inAdministration = departments.includes(DEPARTMENT.administration)
  const isSalesManager = managerDepartments.includes(DEPARTMENT.sales)

  const can = (capability: Capability): boolean => {
    switch (capability) {
      case 'account.view':
      case 'modules.preview':
        return true
      case 'users.view':
        // كل مدير قسم يرى موظفي قسمه، ومدير الإدارة (الأدمن) يرى الجميع.
        // النطاق يُفرض في الواجهة عبر departmentId وفي الباك عبر فحص الملكية.
        return isManager
      case 'users.create':
      case 'users.update':
      case 'users.resetPassword':
        return isAdmin
      case 'contacts.view':
      case 'contacts.filter':
      case 'contacts.edit':
      case 'contacts.import':
        return isAdmin || isSalesManager
      case 'tasks.view':
        // كل مدير قسم يرى المهام، وليس الأدمن فقط
        return isManager
      case 'campaigns.view':
      case 'campaigns.create':
      case 'campaigns.manage':
        return isAdmin || managerDepartments.includes(DEPARTMENT.marketing)
      case 'campaigns.changeStatus':
        return isAdmin
      default:
        return false
    }
  }

  return {
    pairs: list,
    departments,
    managerDepartments,
    isAdmin,
    isManager,
    inAdministration,
    can,
  }
}
