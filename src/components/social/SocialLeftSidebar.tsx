import { memo } from 'react'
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
import { isTeacherRole, resolveUserRoles } from '@/config/navigation.config'
import { useShallow } from 'zustand/react/shallow'
import { useAuthStore } from '@/stores/authStore'
import { SocialLeaderboardCard } from './SocialLeaderboardCard'
import interactions from '@/styles/interactions.module.css'
import surfaces from '@/styles/surfaces.module.css'
import classes from './social.module.css'
import type { ProfileResponse } from '@/types'

interface SocialLeftSidebarProps {
  user?: ProfileResponse
}

export const SocialLeftSidebar = memo(function SocialLeftSidebar({
  user,
}: Readonly<SocialLeftSidebarProps>) {
  const { t } = useTranslation('common')
  const authUser = useAuthStore(
    useShallow((state) => ({
      roles: state.user?.roles,
      role: state.user?.role,
    }))
  )
  const effectiveRoles = resolveUserRoles(
    user?.role ? [user.role] : authUser.roles,
    authUser.role
  )
  const isTeacher = isTeacherRole(effectiveRoles)
  const displayName = user?.full_name?.trim() || user?.email?.trim() || t('social.member')
  const initials = displayName.charAt(0).toUpperCase()
  const studentCode = user?.student_lecturer_code || '—'

  return (
    <Stack gap="sm">
      <Paper component="section" withBorder p="sm">
        <UnstyledButton
          component={Link}
          to="/profile"
          className={`${classes.profileLink} ${interactions.hoverRow}`}
        >
          <Avatar
            src={user?.avatar_url?.trim() || undefined}
            alt={displayName}
            size={40}
            color="brand"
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

      <Paper component="section" withBorder p="xs">
        <FeatureShortcutsNav
          roles={effectiveRoles}
          compact
          itemClassName={classes.compactNavLink}
        />
      </Paper>

      {!isTeacher ? <SocialLeaderboardCard user={user} /> : null}
    </Stack>
  )
})
