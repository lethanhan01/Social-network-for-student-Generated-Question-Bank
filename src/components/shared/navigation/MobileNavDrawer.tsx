import { useEffect, useRef } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { Divider, Drawer, NavLink, ScrollArea, Stack, Text } from '@mantine/core'
import { IconSettings } from '@tabler/icons-react'
import { useTranslation } from 'react-i18next'
import { BrandLogo } from '@/components/shared/BrandLogo'
import { getPrimaryNavItems, resolveUserRoles } from '@/config/navigation.config'
import { FeatureShortcutsNav } from './FeatureShortcutsNav'
import { useShallow } from 'zustand/react/shallow'
import { useAuthStore } from '@/stores/authStore'

interface MobileNavDrawerProps {
  isOpen: boolean
  onClose: () => void
}

export function MobileNavDrawer({
  isOpen,
  onClose,
}: Readonly<MobileNavDrawerProps>) {
  const { t } = useTranslation('common')
  const { pathname } = useLocation()
  const prevPathRef = useRef(pathname)
  const { roles, role } = useAuthStore(
    useShallow((state) => ({
      roles: state.user?.roles,
      role: state.user?.role,
    }))
  )
  const effectiveRoles = resolveUserRoles(roles, role)
  const primaryNavItems = getPrimaryNavItems(effectiveRoles)

  useEffect(() => {
    if (prevPathRef.current !== pathname) {
      prevPathRef.current = pathname
      onClose()
    }
  }, [pathname, onClose])

  return (
    <Drawer
      opened={isOpen}
      onClose={onClose}
      title={<BrandLogo h={28} />}
      size="xs"
      hiddenFrom="md"
      closeButtonProps={{ 'aria-label': t('actions.close', 'Đóng') }}
    >
      <ScrollArea h="calc(100dvh - 5rem)">
        <Stack gap="md">
          <Stack component="nav" aria-label={t('nav.primaryModules')} gap={4}>
            <Text size="xs" fw={600} c="dimmed" tt="uppercase" px="xs">
              {t('nav.primaryModules')}
            </Text>
            {primaryNavItems.map((item) => {
              const isActive =
                pathname === item.to || pathname.startsWith(`${item.to}/`)
              return (
                <NavLink
                  key={item.id}
                  component={Link}
                  to={item.to}
                  label={t(item.labelKey)}
                  leftSection={item.icon}
                  active={isActive}
                  onClick={onClose}
                />
              )
            })}
          </Stack>

          <Divider />

          <FeatureShortcutsNav roles={effectiveRoles} onNavigate={onClose} />

          <Divider />

          <NavLink
            component={Link}
            to="/settings"
            label={t('nav.settings')}
            leftSection={<IconSettings size={18} />}
            active={pathname === '/settings'}
            onClick={onClose}
          />
        </Stack>
      </ScrollArea>
    </Drawer>
  )
}
