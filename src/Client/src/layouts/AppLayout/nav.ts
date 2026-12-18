import type { Capability } from '@/permissions/access'
import type { LucideIcon } from 'lucide-react'
import {
  BarChart3,
  BookOpen,
  BriefcaseBusiness,
  GraduationCap,
  LayoutDashboard,
  ListChecks,
  Megaphone,
  UserRound,
  UsersRound,
} from 'lucide-react'

export interface NavItem {
  labelKey: string // مفتاح بملف i18n/common.json
  to: string
  capability: Capability
  icon: LucideIcon
  section: NavSection
}

export type NavSection = 'work' | 'growth' | 'org'

export const navSections: NavSection[] = ['work', 'growth', 'org']

// يظهر لكل مستخدم ما يملك صلاحيته فقط.
export const navItems: NavItem[] = [
  {
    labelKey: 'nav.dashboard',
    to: '/',
    capability: 'account.view',
    icon: LayoutDashboard,
    section: 'work',
  },
  {
    labelKey: 'nav.tasks',
    to: '/tasks',
    capability: 'tasks.view',
    icon: ListChecks,
    section: 'work',
  },
  {
    labelKey: 'nav.clients',
    to: '/clients',
    capability: 'contacts.view',
    icon: BriefcaseBusiness,
    section: 'work',
  },
  {
    labelKey: 'nav.campaigns',
    to: '/campaigns',
    capability: 'campaigns.view',
    icon: Megaphone,
    section: 'growth',
  },
  {
    labelKey: 'nav.courses',
    to: '/courses',
    capability: 'courses.view',
    icon: BookOpen,
    section: 'growth',
  },
  {
    labelKey: 'nav.students',
    to: '/students',
    capability: 'students.view',
    icon: GraduationCap,
    section: 'growth',
  },
  {
    labelKey: 'nav.users',
    to: '/users',
    capability: 'users.view',
    icon: UsersRound,
    section: 'growth',
  },
  {
    labelKey: 'nav.reports',
    to: '/reports',
    capability: 'reports.view',
    icon: BarChart3,
    section: 'org',
  },
  {
    labelKey: 'nav.account',
    to: '/account',
    capability: 'account.view',
    icon: UserRound,
    section: 'org',
  },
]
