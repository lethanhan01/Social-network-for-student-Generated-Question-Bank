import { Link, useLocation } from 'react-router-dom'
import { Group, Paper, UnstyledButton } from '@mantine/core'
import { useTranslation } from 'react-i18next'
import { getPrimaryNavItems, resolveUserRoles } from '@/config/navigation.config'
import { useShallow } from 'zustand/react/shallow'
import { useAuthStore } from '@/stores/authStore'
import classes from './navigation.module.css'

export function BottomNavBar() {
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
    <Paper
      component="nav"
      aria-label={t('nav.mobileNav')}
      hiddenFrom="md"
      radius={0}
      className={classes.bottomBar}
    >
      <Group grow h="100%" gap={0}>
        {navItems.map((item) => {
          const label = t(item.labelKey)
          const isActive =
            pathname === item.to ||
            (item.to !== '/feed' && pathname.startsWith(`${item.to}/`))

          return (
            <UnstyledButton
              key={item.id}
              component={Link}
              to={item.to}
              aria-label={label}
              aria-current={isActive ? 'page' : undefined}
              mod={{ active: isActive }}
              className={classes.bottomItem}
            >
              {item.icon}
            </UnstyledButton>
          )
        })}
      </Group>
    </Paper>
  )
}
