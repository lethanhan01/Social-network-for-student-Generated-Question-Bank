import { Link, useLocation } from 'react-router-dom'
import {
  ActionIcon,
  Anchor,
  Box,
  Burger,
  useComputedColorScheme,
  useMantineColorScheme,
} from '@mantine/core'
import { IconMessageCircle, IconMoon, IconSun } from '@tabler/icons-react'
import { useTranslation } from 'react-i18next'
import { BrandLogo } from '@/components/shared/BrandLogo'
import { TopbarNav } from './TopbarNav'
import { TopbarSearch } from './TopbarSearch'
import { TopbarNotificationPopover } from './TopbarNotificationPopover'
import { TopbarAvatarDropdown } from './TopbarAvatarDropdown'
import type { TopbarProps } from './topbar.types'
import interactions from '@/styles/interactions.module.css'
import topbarClasses from './topbar.module.css'

export function Topbar({
  className,
  isMobileMenuOpen = false,
  onToggleMobileMenu,
}: Readonly<TopbarProps> = {}) {
  const { t } = useTranslation('common')
  const { pathname } = useLocation()
  const { setColorScheme } = useMantineColorScheme()
  const computedColorScheme = useComputedColorScheme('light', {
    getInitialValueInEffect: true,
  })
  const toggleLabel = isMobileMenuOpen ? t('nav.closeMenu') : t('nav.openMenu')
  const isMessagesActive = pathname.startsWith('/messages')

  return (
    <Box
      component="header"
      className={
        className
          ? `${topbarClasses.topbarGrid} ${className}`
          : topbarClasses.topbarGrid
      }
    >
      <Box className={topbarClasses.topbarLeft}>
        {onToggleMobileMenu ? (
          <Burger
            opened={isMobileMenuOpen}
            onClick={onToggleMobileMenu}
            hiddenFrom="md"
            size="sm"
            aria-label={toggleLabel}
            aria-expanded={isMobileMenuOpen}
          />
        ) : null}

        <Anchor component={Link} to="/feed" className={interactions.brandLink}>
          <BrandLogo h={28} />
        </Anchor>

        <TopbarSearch />
      </Box>

      <TopbarNav className={topbarClasses.topbarCenter} />

      <Box className={topbarClasses.topbarRight}>
        <ActionIcon
          component={Link}
          to="/messages"
          variant={isMessagesActive ? 'light' : 'subtle'}
          color={isMessagesActive ? 'brand' : 'neutral'}
          size={36}
          aria-label={t('nav.messages')}
          aria-current={isMessagesActive ? 'page' : undefined}
        >
          <IconMessageCircle size={18} stroke={1.75} aria-hidden="true" />
        </ActionIcon>

        <TopbarNotificationPopover />

        <ActionIcon
          variant="subtle"
          color="neutral"
          size={36}
          aria-label={t('theme.toggle', 'Toggle color scheme')}
          onClick={() =>
            setColorScheme(computedColorScheme === 'dark' ? 'light' : 'dark')
          }
        >
          {computedColorScheme === 'dark' ? (
            <IconSun size={18} stroke={1.75} aria-hidden="true" />
          ) : (
            <IconMoon size={18} stroke={1.75} aria-hidden="true" />
          )}
        </ActionIcon>

        <TopbarAvatarDropdown />
      </Box>
    </Box>
  )
}

export type { TopbarProps } from './topbar.types'
