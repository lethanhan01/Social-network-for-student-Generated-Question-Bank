import { Link, useLocation } from 'react-router-dom'
import { ActionIcon, Group, Tooltip } from '@mantine/core'
import { useTranslation } from 'react-i18next'
import { getPrimaryNavItems, resolveUserRoles } from '@/config/navigation.config'
import { useAuthStore } from '@/stores/authStore'
import topbarClasses from './topbar.module.css'

interface TopbarNavProps {
  className?: string
}

export function TopbarNav({ className }: Readonly<TopbarNavProps>) {
  const { t } = useTranslation('common')
  const { pathname } = useLocation()
  const user = useAuthStore((state) => state.user)
  const effectiveRoles = resolveUserRoles(user?.roles, user?.role)

  if (!user || !effectiveRoles) {
    return null
  }

  const navItems = getPrimaryNavItems(effectiveRoles)

  return (
    <Group
      component="nav"
      aria-label={t('nav.mainNav')}
      gap={6}
      justify="center"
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
              variant={isActive ? 'light' : 'subtle'}
              color={isActive ? 'brand' : 'neutral'}
              size={36}
              radius="md"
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
