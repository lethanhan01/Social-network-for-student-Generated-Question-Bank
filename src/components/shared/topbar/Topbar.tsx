import { Link, useLocation } from 'react-router-dom'
import {
  ActionIcon,
  Anchor,
  Burger,
  Group,
  useComputedColorScheme,
  useMantineColorScheme,
} from '@mantine/core'
import { IconMessageCircle, IconMoon, IconSun } from '@tabler/icons-react'
import { useTranslation } from 'react-i18next'
import { BrandLogo } from '@/components/shared/BrandLogo'
import { TopbarNav } from './TopbarNav'
import { TopbarSearch } from './TopbarSearch'
import { TopbarAvatarDropdown } from './TopbarAvatarDropdown'
import type { TopbarProps } from './topbar.types'
import interactions from '@/styles/interactions.module.css'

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
    <Group
      component="header"
      h="100%"
      px="md"
      justify="space-between"
      gap="sm"
      wrap="nowrap"
      className={className}
    >
      <Group gap="xs" wrap="nowrap">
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
          <BrandLogo h={32} />
        </Anchor>

        <TopbarSearch />
      </Group>

      <TopbarNav />

      <Group gap="xs" wrap="nowrap">
        <ActionIcon
          component={Link}
          to="/messages"
          variant={isMessagesActive ? 'light' : 'subtle'}
          color={isMessagesActive ? 'brand' : 'neutral'}
          size="lg"
          radius="xl"
          aria-label={t('nav.messages')}
          aria-current={isMessagesActive ? 'page' : undefined}
        >
          <IconMessageCircle size={20} />
        </ActionIcon>

        <ActionIcon
          variant="subtle"
          color="neutral"
          size="lg"
          radius="xl"
          aria-label={t('theme.toggle', 'Toggle color scheme')}
          onClick={() =>
            setColorScheme(computedColorScheme === 'dark' ? 'light' : 'dark')
          }
        >
          {computedColorScheme === 'dark' ? (
            <IconSun size={20} />
          ) : (
            <IconMoon size={20} />
          )}
        </ActionIcon>

        <TopbarAvatarDropdown />
      </Group>
    </Group>
  )
}

export type { TopbarProps } from './topbar.types'
