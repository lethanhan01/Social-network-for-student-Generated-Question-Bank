import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import {
  Avatar,
  Badge,
  Group,
  Paper,
  Stack,
  Text,
  Title,
  UnstyledButton,
} from '@mantine/core'
import { FeatureShortcutsNav } from '@/components/shared/navigation/FeatureShortcutsNav'
import { resolveUserRoles } from '@/config/navigation.config'
import { useAuthStore } from '@/stores/authStore'
import interactions from '@/styles/interactions.module.css'
import surfaces from '@/styles/surfaces.module.css'
import classes from './social.module.css'
import type { ProfileResponse } from '@/types'

interface SocialLeftSidebarProps {
  user?: ProfileResponse
}

export function SocialLeftSidebar({ user }: Readonly<SocialLeftSidebarProps>) {
  const { t } = useTranslation('common')
  const authUser = useAuthStore((state) => state.user)
  const effectiveRoles = resolveUserRoles(
    user?.role ? [user.role] : authUser?.roles,
    authUser?.role
  )
  const displayName = user?.full_name || user?.email || t('social.member')
  const initials = displayName.trim().charAt(0).toUpperCase()
  const studentCode = user?.student_lecturer_code || '—'

  return (
    <Stack gap="sm">
      <Paper component="section" withBorder radius="md" p="sm">
        <UnstyledButton
          component={Link}
          to="/profile"
          className={`${classes.profileLink} ${interactions.hoverRow}`}
        >
          <Avatar
            src={user?.avatar_url || undefined}
            alt={displayName}
            size={40}
            color="brand"
            radius="xl"
          >
            {initials}
          </Avatar>
          <Stack gap={2} flex={1} miw={0}>
            <Title order={2} size="sm" fw={700} lineClamp={1}>
              {displayName}
            </Title>
            <Group gap={6} wrap="wrap">
              <Text size="xs" c="dimmed" truncate="end">
                {t('social.studentCode', { code: studentCode })}
              </Text>
              <Badge color="brand" variant="light" size="xs">
                {t(
                  user?.role === 'LECTURER'
                    ? 'social.roleLecturer'
                    : 'social.roleStudent'
                )}
              </Badge>
            </Group>
          </Stack>
        </UnstyledButton>

        {user?.bio ? (
          <Text
            size="xs"
            c="dimmed"
            fs="italic"
            lineClamp={2}
            mt="xs"
            pt="xs"
            className={surfaces.borderedTop}
          >
            &ldquo;{user.bio}&rdquo;
          </Text>
        ) : null}
      </Paper>

      <Paper component="section" withBorder radius="md" p="xs">
        <FeatureShortcutsNav
          roles={effectiveRoles}
          compact
          itemClassName={classes.compactNavLink}
        />
      </Paper>
    </Stack>
  )
}
