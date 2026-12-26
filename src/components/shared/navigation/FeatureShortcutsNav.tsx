import { Link, useLocation } from 'react-router-dom'
import { NavLink, Stack, Text } from '@mantine/core'
import { IconSparkles } from '@tabler/icons-react'
import { useTranslation } from 'react-i18next'
import {
  getSecondaryShortcutItems,
  resolveUserRoles,
} from '@/config/navigation.config'
import { useAuthStore, type Role } from '@/stores/authStore'

export interface FeatureShortcutsNavProps {
  roles?: Role[]
  showAllPosts?: boolean
  isAllPostsActive?: boolean
  onSelectAllPosts?: () => void
  onNavigate?: () => void
  compact?: boolean
  itemClassName?: string
  className?: string
}

export function FeatureShortcutsNav({
  roles,
  showAllPosts = false,
  isAllPostsActive = false,
  onSelectAllPosts,
  onNavigate,
  compact = false,
  itemClassName,
  className,
}: Readonly<FeatureShortcutsNavProps>) {
  const { t } = useTranslation('common')
  const { pathname } = useLocation()
  const authUser = useAuthStore((state) => state.user)
  const effectiveRoles = resolveUserRoles(
    roles ?? authUser?.roles,
    authUser?.role
  )

  if (!effectiveRoles || effectiveRoles.length === 0) {
    return null
  }

  const shortcutItems = getSecondaryShortcutItems(effectiveRoles)

  return (
    <Stack
      component="nav"
      aria-label={t('nav.shortcuts')}
      gap={compact ? 2 : 4}
      className={className}
    >
      <Text
        size="xs"
        fw={700}
        c="dimmed"
        tt="uppercase"
        px="xs"
        py={compact ? 2 : 0}
      >
        {t('nav.shortcuts')}
      </Text>
      {showAllPosts ? (
        <NavLink
          component={Link}
          to="/feed"
          label={t('feed.allPosts')}
          leftSection={<IconSparkles size={18} aria-hidden="true" />}
          active={isAllPostsActive && pathname === '/feed'}
          aria-current={
            isAllPostsActive && pathname === '/feed' ? 'page' : undefined
          }
          className={itemClassName}
          onClick={() => {
            onSelectAllPosts?.()
            onNavigate?.()
          }}
        />
      ) : null}
      {shortcutItems.map((item) => {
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
            aria-current={isActive ? 'page' : undefined}
            className={itemClassName}
            onClick={onNavigate}
          />
        )
      })}
    </Stack>
  )
}
