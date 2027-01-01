
// Permission model matches the backend:
// Users own (department + role) pairs.
// Authorization decisions are based on these pairs.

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

export type DepartmentName =
    (typeof DEPARTMENT)[keyof typeof DEPARTMENT]

export type RoleName = (typeof ROLE)[keyof typeof ROLE]

// PermissionDto returned by login / user details.
export interface PermissionPair {
    id: string
    departmentName: string
    roleName: string
}

// Frontend capabilities mapped to backend authorization rules.
export type Capability =
    | 'account.view'
    | 'users.view'
    | 'users.create'
    | 'users.update'
    | 'users.resetPassword'
    | 'contacts.view'
    | 'contacts.profile'
    | 'contacts.filter'
    | 'contacts.edit'
    | 'contacts.import'
    | 'tasks.view'
    | 'tasks.create'
    | 'tasks.update'
    | 'tasks.changeStatus'
    | 'tasks.delete'
    | 'leads.updateStatus'
    | 'payments.create'
    | 'enrollments.create'
    | 'campaigns.view'
    | 'campaigns.create'
    | 'campaigns.manage'
    | 'campaigns.changeStatus'
    | 'issues.view'
    | 'issues.create'
    | 'issues.manageAll'
    | 'courses.view'
    | 'courses.manage'
    | 'students.view'
    | 'reports.view'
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

const normalize = (value: string) =>
    value.trim().replace(/\s+/g, ' ')

const isManagerPair = (pair: PermissionPair) =>
    normalize(pair.roleName) === ROLE.manager

const isPairOf = (pair: PermissionPair, department: string) =>
    normalize(pair.departmentName) === department

const unique = (values: string[]) =>
    [...new Set(values.filter(Boolean))]

export function buildAccess(
    pairs: readonly PermissionPair[],
): Access {
    const list = [...pairs]

    const departments = unique(
        list.map((pair) => normalize(pair.departmentName)),
    )

    const managerDepartments = unique(
        list
            .filter(isManagerPair)
            .map((pair) => normalize(pair.departmentName)),
    )

    const isAdmin = list.some(
        (pair) =>
            isPairOf(pair, DEPARTMENT.administration) &&
            isManagerPair(pair),
    )

    const isManager = managerDepartments.length > 0

    const inAdministration = departments.includes(
        DEPARTMENT.administration,
    )

    const isSalesManager = managerDepartments.includes(
        DEPARTMENT.sales,
    )

    const can = (capability: Capability): boolean => {
        switch (capability) {
            case 'account.view':
            case 'modules.preview':
                return true

            case 'users.view':
                return isManager

            case 'users.create':
            case 'users.update':
            case 'users.resetPassword':
                return isAdmin

            // GetContactsQuery: customer service can list, but without the campaign,
            // track, lead status and tag filters.
            case 'contacts.view':
                return (
                    isAdmin ||
                    isSalesManager ||
                    departments.includes(DEPARTMENT.customerService)
                )

            case 'contacts.filter':
                return isAdmin || isSalesManager

            // Unified profile is opened from tasks/clients; allow any authenticated employee.
            // Backend still enforces section/ownership rules and returns 403 when needed.
            case 'contacts.profile':
                return true

            case 'contacts.edit':
                // Matches backend UpdateContactCommand (sales/marketing/academic/customer-service, employee or manager; admin manager included).
                return (
                    isAdmin ||
                    departments.includes(DEPARTMENT.sales) ||
                    departments.includes(DEPARTMENT.marketing) ||
                    departments.includes(DEPARTMENT.customerService) ||
                    departments.includes(DEPARTMENT.academic)
                )

            case 'contacts.import':
                // Keep existing import UI restriction unless backend contract is confirmed otherwise.
                return isAdmin || isSalesManager

            case 'tasks.view':
            case 'tasks.changeStatus':
                return true

            // CreateTaskCommand: مدير الإدارة، مدير/موظف المبيعات، مدير التسويق،
            // مدير التوجيه الأكاديمي، مدير/موظف خدمة العملاء. الموظف يسند لنفسه فقط.
            case 'tasks.create':
                return (
                    isAdmin ||
                    departments.includes(DEPARTMENT.sales) ||
                    departments.includes(DEPARTMENT.customerService) ||
                    managerDepartments.includes(DEPARTMENT.marketing) ||
                    managerDepartments.includes(DEPARTMENT.academic)
                )

            case 'tasks.update':
                return isManager

            case 'tasks.delete':
                return isAdmin

            case 'leads.updateStatus':
            case 'payments.create':
            case 'enrollments.create':
                return (
                    isAdmin ||
                    departments.includes(DEPARTMENT.sales)
                )

            case 'campaigns.view':
            case 'campaigns.create':
            case 'campaigns.manage':
                return (
                    isAdmin ||
                    managerDepartments.includes(DEPARTMENT.marketing)
                )

            case 'campaigns.changeStatus':
                return isAdmin

            // المشاكل (IssuesController): مدير الإدارة + قسم خدمة العملاء (موظف/مدير).
            // الموظف يرى ما أُسند إليه أو ما أنشأه فقط؛ الباك يرجع 403 لغير ذلك.
            case 'issues.view':
            case 'issues.create':
                return (
                    isAdmin ||
                    departments.includes(DEPARTMENT.customerService)
                )

            // عرض كل المشاكل وتعديل أي مشكلة: مدير الإدارة أو مدير خدمة العملاء (IsOwnerAsync في الباك).
            case 'issues.manageAll':
                return (
                    isAdmin ||
                    managerDepartments.includes(DEPARTMENT.customerService)
                )

            // الكورسات (CoursesController): العرض لمدير الإدارة ومدير/موظف المبيعات
            // (GetCoursesPageQuery و GetDeatildCourseQuery). التوجيه الأكاديمي يأخذ 403 من الباك.
            case 'courses.view':
                return (
                    isAdmin ||
                    departments.includes(DEPARTMENT.sales)
                )

            // الإنشاء والتعديل: مدير الإدارة أو مدير المبيعات (CreateCourseCommand و UpdateCourseCommand)
            case 'courses.manage':
                return isAdmin || isSalesManager

            // الطلاب المشتركون: التوجيه الأكاديمي (موظف/مدير) كما في صلاحيات قسم الطلاب بالباك + الإدارة.
            case 'students.view':
                return (
                    isAdmin ||
                    departments.includes(DEPARTMENT.academic)
                )

            // التقارير: إدارة التقارير للمدراء + موظفو الإدارة (لوحة المؤشرات الموحّدة).
            case 'reports.view':
                return isManager || inAdministration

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
