import { Link, useLocation } from 'react-router-dom'
import { ActionIcon, Group, Tooltip } from '@mantine/core'
import { useTranslation } from 'react-i18next'
import { getPrimaryNavItems, resolveUserRoles } from '@/config/navigation.config'
import { useShallow } from 'zustand/react/shallow'
import { useAuthStore } from '@/stores/authStore'
import topbarClasses from './topbar.module.css'

interface TopbarNavProps {
  className?: string
}

export function TopbarNav({ className }: Readonly<TopbarNavProps>) {
  const { t } = useTranslation('common')
  const { pathname } = useLocation()
  const { hasUser, roles, role } = useAuthStore(
    useShallow((state) => ({
      hasUser: Boolean(state.user),
      roles: state.user?.roles,
      role: state.user?.role,
    }))
  )
  const effectiveRoles = resolveUserRoles(roles, role)

  if (!hasUser || !effectiveRoles) {
    return null
  }

  const navItems = getPrimaryNavItems(effectiveRoles)

  return (
    <Group
      component="nav"
      aria-label={t('nav.mainNav')}
      gap="xs"
      justify="center"
      wrap="nowrap"
      visibleFrom="md"
      className={className}
    >
      {navItems.map((item) => {
        const label = t(item.labelKey)
        const isActive =
          pathname === item.to ||
          (item.to !== '/feed' && pathname.startsWith(`${item.to}/`))

        return (
          <Tooltip key={item.id} label={label} position="bottom" openDelay={300}>
            <ActionIcon
              component={Link}
              to={item.to}
              variant={isActive ? 'transparent' : 'subtle'}
              color={isActive ? 'brand' : 'neutral'}
              className={topbarClasses.navIconBtn}
              aria-label={label}
              aria-current={isActive ? 'page' : undefined}
            >
              {item.icon}
            </ActionIcon>
          </Tooltip>
        )
      })}
    </Group>
  )
}
