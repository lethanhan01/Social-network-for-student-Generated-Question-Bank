import type { ReactNode } from 'react'
import type { ParseKeys } from 'i18next'
import {
  IconBell,
  IconBook,
  IconCalendarCheck,
  IconCheckbox,
  IconDeviceGamepad2,
  IconHelpCircle,
  IconHome,
  IconLayoutDashboard,
  IconPencil,
  IconShoppingBag,
  IconUsers,
} from '@tabler/icons-react'
import type { Role } from '@/stores/authStore'

export interface NavItemConfig {
  id: string
  labelKey: ParseKeys<'common'>
  defaultLabel: string
  to: string
  icon: ReactNode
}

export const PRIMARY_NAV_ITEMS: NavItemConfig[] = [
  {
    id: 'feed',
    labelKey: 'nav.feed',
    defaultLabel: 'Mạng xã hội học tập',
    to: '/feed',
    icon: <IconHome size={22} />,
  },
  {
    id: 'friends',
    labelKey: 'nav.friends',
    defaultLabel: 'Bạn bè & kết nối',
    to: '/friends',
    icon: <IconUsers size={22} />,
  },
  {
    id: 'questions',
    labelKey: 'nav.questions',
    defaultLabel: 'Ngân hàng câu hỏi',
    to: '/student/subjects',
    icon: <IconHelpCircle size={22} />,
  },
  {
    id: 'minigames',
    labelKey: 'nav.minigames',
    defaultLabel: 'Đấu trường Minigame',
    to: '/student/gamification/minigames',
    icon: <IconDeviceGamepad2 size={22} />,
  },
  {
    id: 'shop',
    labelKey: 'nav.shop',
    defaultLabel: 'Cửa hàng & túi đồ',
    to: '/student/shop',
    icon: <IconShoppingBag size={22} />,
  },
]

export const TEACHER_PRIMARY_NAV_ITEMS: NavItemConfig[] = [
  {
    id: 'feed',
    labelKey: 'nav.feed',
    defaultLabel: 'Mạng xã hội học tập',
    to: '/feed',
    icon: <IconHome size={22} />,
  },
  {
    id: 'teacher-dashboard',
    labelKey: 'nav.teacherDashboard',
    defaultLabel: 'Tổng quan giảng dạy',
    to: '/teacher/dashboard',
    icon: <IconLayoutDashboard size={22} />,
  },
  {
    id: 'classes',
    labelKey: 'nav.classes',
    defaultLabel: 'Lớp học phần',
    to: '/teacher/classes',
    icon: <IconUsers size={22} />,
  },
  {
    id: 'reviews',
    labelKey: 'nav.reviews',
    defaultLabel: 'Thẩm định câu hỏi',
    to: '/teacher/reviews',
    icon: <IconCheckbox size={22} />,
  },
  {
    id: 'exams',
    labelKey: 'nav.exams',
    defaultLabel: 'Ngân hàng đề thi',
    to: '/teacher/exams',
    icon: <IconBook size={22} />,
  },
]

export const SECONDARY_SHORTCUT_ITEMS: NavItemConfig[] = [
  {
    id: 'dashboard',
    labelKey: 'nav.dashboard',
    defaultLabel: 'Tổng quan học tập',
    to: '/student/dashboard',
    icon: <IconLayoutDashboard size={18} />,
  },
  {
    id: 'practice',
    labelKey: 'nav.practice',
    defaultLabel: 'Luyện đề thi',
    to: '/student/practice',
    icon: <IconBook size={18} />,
  },
  {
    id: 'proposals',
    labelKey: 'nav.proposals',
    defaultLabel: 'Đề xuất câu hỏi',
    to: '/student/proposals',
    icon: <IconPencil size={18} />,
  },
  {
    id: 'leaderboard',
    labelKey: 'nav.leaderboard',
    defaultLabel: 'Điểm danh & Vinh danh',
    to: '/student/gamification/leaderboard',
    icon: <IconCalendarCheck size={18} />,
  },
]

export const TEACHER_SECONDARY_SHORTCUT_ITEMS: NavItemConfig[] = [
  {
    id: 'teacher-dashboard',
    labelKey: 'nav.teacherDashboard',
    defaultLabel: 'Tổng quan giảng dạy',
    to: '/teacher/dashboard',
    icon: <IconLayoutDashboard size={18} />,
  },
  {
    id: 'classes',
    labelKey: 'nav.classes',
    defaultLabel: 'Lớp học phần',
    to: '/teacher/classes',
    icon: <IconUsers size={18} />,
  },
  {
    id: 'reviews',
    labelKey: 'nav.reviews',
    defaultLabel: 'Thẩm định câu hỏi',
    to: '/teacher/reviews',
    icon: <IconCheckbox size={18} />,
  },
  {
    id: 'exams',
    labelKey: 'nav.exams',
    defaultLabel: 'Ngân hàng đề thi',
    to: '/teacher/exams',
    icon: <IconBook size={18} />,
  },
  {
    id: 'friends',
    labelKey: 'nav.friends',
    defaultLabel: 'Bạn bè & kết nối',
    to: '/friends',
    icon: <IconUsers size={18} />,
  },
  {
    id: 'notifications',
    labelKey: 'notification.title',
    defaultLabel: 'Thông báo',
    to: '/notifications',
    icon: <IconBell size={18} />,
  },
]

export function isTeacherRole(roles?: Role[]): boolean {
  return Boolean(
    roles?.some((r) => ['TEACHER', 'LECTURER', 'ADMIN'].includes(r.toUpperCase()))
  )
}

export function resolveUserRoles(roles?: Role[], role?: Role): Role[] | undefined {
  if (roles && roles.length > 0) return roles
  return role ? [role] : undefined
}

export function getPrimaryNavItems(roles?: Role[]): NavItemConfig[] {
  return isTeacherRole(roles) ? TEACHER_PRIMARY_NAV_ITEMS : PRIMARY_NAV_ITEMS
}

export function getSecondaryShortcutItems(roles?: Role[]): NavItemConfig[] {
  return isTeacherRole(roles)
    ? TEACHER_SECONDARY_SHORTCUT_ITEMS
    : SECONDARY_SHORTCUT_ITEMS
}
