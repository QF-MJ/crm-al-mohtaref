import type { Capability } from '@/permissions/access'
import type { LucideIcon } from 'lucide-react'
import {
  BarChart3,
  BookOpen,
  BriefcaseBusiness,
  GraduationCap,
  Headset,
  LayoutDashboard,
  ListChecks,
  Megaphone,
  UserRound,
  UsersRound,
} from 'lucide-react'

export type NavSection = 'main' | 'records' | 'admin' | 'personal'

export interface NavItem {
  labelKey: string // مفتاح بملف i18n/common.json
  to: string
  capability: Capability
  icon: LucideIcon
  section: NavSection
}

// يظهر لكل مستخدم ما يملك صلاحيته فقط.
export const navItems: NavItem[] = [
  {
    labelKey: 'nav.dashboard',
    to: '/',
    capability: 'account.view',
    icon: LayoutDashboard,
    section: 'main',
  },
  {
    labelKey: 'nav.tasks',
    to: '/tasks',
    capability: 'tasks.view',
    icon: ListChecks,
    section: 'main',
  },
  {
    labelKey: 'nav.issues',
    to: '/issues',
    capability: 'issues.view',
    icon: Headset,
    section: 'main',
  },
  {
    labelKey: 'nav.clients',
    to: '/clients',
    capability: 'contacts.view',
    icon: BriefcaseBusiness,
    section: 'records',
  },
  {
    labelKey: 'nav.students',
    to: '/students',
    capability: 'students.view',
    icon: GraduationCap,
    section: 'records',
  },
  {
    labelKey: 'nav.campaigns',
    to: '/campaigns',
    capability: 'campaigns.view',
    icon: Megaphone,
    section: 'records',
  },
  {
    labelKey: 'nav.courses',
    to: '/courses',
    capability: 'courses.view',
    icon: BookOpen,
    section: 'records',
  },
  {
    labelKey: 'nav.users',
    to: '/users',
    capability: 'users.view',
    icon: UsersRound,
    section: 'admin',
  },
  {
    labelKey: 'nav.reports',
    to: '/reports',
    capability: 'reports.view',
    icon: BarChart3,
    section: 'admin',
  },
  {
    labelKey: 'nav.account',
    to: '/account',
    capability: 'account.view',
    icon: UserRound,
    section: 'personal',
  },
]
