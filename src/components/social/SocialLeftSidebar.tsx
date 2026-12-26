import { useTranslation } from 'react-i18next'
import { Avatar, Badge, Divider, Group, Stack, Text, Title } from '@mantine/core'
import { FeatureShortcutsNav } from '@/components/shared/navigation/FeatureShortcutsNav'
import { resolveUserRoles } from '@/config/navigation.config'
import { useAuthStore } from '@/stores/authStore'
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
    <Stack component="section" gap="sm" p="xs">
      <Group component="header" gap="sm" wrap="nowrap">
        <Avatar
          src={user?.avatar_url || undefined}
          alt={displayName}
          size="lg"
          color="brand"
          radius="xl"
        >
          {initials}
        </Avatar>
        <Stack gap={4} flex={1} miw={0}>
          <Title order={3} size="sm" fw={700} lineClamp={1}>
            {displayName}
          </Title>
          <Group gap="xs" wrap="wrap">
            <Text size="xs" c="dimmed" truncate="end">
              {t('social.studentCode', { code: studentCode })}
            </Text>
            <Badge color="brand" variant="light" size="xs">
              {t(user?.role === 'LECTURER' ? 'social.roleLecturer' : 'social.roleStudent')}
            </Badge>
          </Group>
        </Stack>
      </Group>

      {user?.bio ? (
        <Text size="xs" c="dimmed" fs="italic" px={4}>
          &ldquo;{user.bio}&rdquo;
        </Text>
      ) : null}

      <Divider />

      <FeatureShortcutsNav roles={effectiveRoles} />
    </Stack>
  )
}
