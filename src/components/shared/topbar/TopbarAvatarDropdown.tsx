import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Avatar, Box, Menu, Text, UnstyledButton } from '@mantine/core'
import {
  IconLayoutDashboard,
  IconLogout,
  IconSettings,
  IconUser,
} from '@tabler/icons-react'
import { useTranslation } from 'react-i18next'
import { useShallow } from 'zustand/react/shallow'
import { useAuthStore } from '@/stores/authStore'
import { authService } from '@/services/auth.service'
import { isTeacherRole, resolveUserRoles } from '@/config/navigation.config'
import { toast } from '@/lib/toast'

export function TopbarAvatarDropdown() {
  const user = useAuthStore(
    useShallow((state) => ({
      roles: state.user?.roles,
      role: state.user?.role,
      fullName: state.user?.fullName,
      avatarUrl: state.user?.avatarUrl,
      email: state.user?.email,
    }))
  )
  const clearAuth = useAuthStore((state) => state.clearAuth)
  const [open, setOpen] = useState(false)
  const navigate = useNavigate()
  const { t } = useTranslation('common')
  const isTeacher = isTeacherRole(resolveUserRoles(user?.roles, user?.role))

  const initials = user?.fullName
    ? user.fullName.trim().charAt(0).toUpperCase()
    : 'U'

  function goProfile() {
    setOpen(false)
    navigate('/profile')
  }

  function goDashboard() {
    setOpen(false)
    navigate(isTeacher ? '/teacher/dashboard' : '/student/dashboard')
  }

  function goSettings() {
    setOpen(false)
    navigate('/settings')
  }

  async function handleLogout() {
    setOpen(false)
    try {
      await authService.logout()
    } catch {
      // Ignore network errors during logout
    } finally {
      clearAuth()
      toast.success(t('user.logoutSuccess', 'Đã đăng xuất thành công'))
      navigate('/login', { replace: true })
    }
  }

  return (
    <Menu
      opened={open}
      onChange={setOpen}
      position="bottom-end"
      shadow="md"
      width={240}
    >
      <Menu.Target>
        <UnstyledButton aria-label={t('user.menu', 'Menu người dùng')}>
          <Avatar
            src={user?.avatarUrl ?? undefined}
            alt={user?.fullName ?? 'User'}
            size={32}
            color="brand"
          >
            {initials}
          </Avatar>
        </UnstyledButton>
      </Menu.Target>

      <Menu.Dropdown>
        <Box px="sm" py="xs">
          <Text size="sm" fw={600} truncate>
            {user?.fullName || t('social.member')}
          </Text>
          {user?.email ? (
            <Text size="xs" c="dimmed" truncate>
              {user.email}
            </Text>
          ) : null}
        </Box>

        <Menu.Divider />

        <Menu.Item leftSection={<IconUser size={16} />} onClick={goProfile}>
          {t('user.profile', 'Hồ sơ cá nhân')}
        </Menu.Item>

        <Menu.Item
          leftSection={<IconLayoutDashboard size={16} />}
          onClick={goDashboard}
        >
          {isTeacher ? t('nav.teacherDashboard') : t('nav.dashboard')}
        </Menu.Item>

        <Menu.Item leftSection={<IconSettings size={16} />} onClick={goSettings}>
          {t('nav.settings', 'Cài đặt hệ thống')}
        </Menu.Item>

        <Menu.Divider />

        <Menu.Item
          color="danger"
          leftSection={<IconLogout size={16} />}
          onClick={() => void handleLogout()}
        >
          {t('user.logout', 'Đăng xuất')}
        </Menu.Item>
      </Menu.Dropdown>
    </Menu>
  )
}
