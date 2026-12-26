import { useTranslation } from 'react-i18next'
import {
  Badge,
  Group,
  Image,
  Paper,
  SimpleGrid,
  Stack,
  Text,
  ThemeIcon,
  Title,
} from '@mantine/core'
import { IconAward, IconShieldExclamation } from '@tabler/icons-react'
import { useUserBadgesQuery } from '@/hooks/queries/useGamificationQuery'
import { formatDate } from '@/utils/date'
import surfaces from '@/styles/surfaces.module.css'

interface ProfileBadgesCardProps {
  userId?: number
}

export function ProfileBadgesCard({
  userId,
}: Readonly<ProfileBadgesCardProps>) {
  const { t } = useTranslation()
  const { data: badges = [], isLoading } = useUserBadgesQuery(userId)

  return (
    <Paper withBorder radius="md" p="md">
      <Stack gap="sm">
        <Group component="header" justify="space-between">
          <Group gap="xs">
            <ThemeIcon size="sm" variant="light" color="warning">
              <IconAward size={14} />
            </ThemeIcon>
            <Title order={3} size="h5">
              {t('profile.badgesTitle')}
            </Title>
          </Group>
          <Badge variant="light" color="brand" size="sm">
            {badges.length} {t('profile.badgeUnit')}
          </Badge>
        </Group>

        {isLoading ? (
          <Text size="xs" c="dimmed" ta="center" py="xs">
            {t('common.loading')}
          </Text>
        ) : badges.length > 0 ? (
          <SimpleGrid cols={2} spacing="xs">
            {badges.map((badge) => (
              <Paper
                key={badge.badge_id || badge.name}
                withBorder
                radius="md"
                p="sm"
                className={surfaces.subtleSurface}
              >
                <Stack align="center" gap={4}>
                  {badge.icon_url ? (
                    <Image
                      src={badge.icon_url}
                      alt={badge.name || t('profile.badgeUnit')}
                      h={40}
                      w={40}
                      fit="contain"
                    />
                  ) : (
                    <ThemeIcon
                      size={40}
                      radius="xl"
                      variant="light"
                      color="warning"
                    >
                      <IconAward size={20} />
                    </ThemeIcon>
                  )}
                  <Text size="xs" fw={600} ta="center" lineClamp={1}>
                    {badge.name}
                  </Text>
                  {badge.description ? (
                    <Text size="xs" c="dimmed" ta="center" lineClamp={2}>
                      {badge.description}
                    </Text>
                  ) : null}
                  {badge.earned_at ? (
                    <Text
                      component="time"
                      dateTime={badge.earned_at}
                      size="xs"
                      c="dimmed"
                    >
                      {formatDate(badge.earned_at)}
                    </Text>
                  ) : null}
                </Stack>
              </Paper>
            ))}
          </SimpleGrid>
        ) : (
          <Stack align="center" gap="xs" py="sm">
            <ThemeIcon size="lg" radius="xl" variant="light" color="neutral">
              <IconShieldExclamation size={20} />
            </ThemeIcon>
            <Text size="xs" c="dimmed" ta="center">
              {t('profile.emptyBadges')}
            </Text>
          </Stack>
        )}
      </Stack>
    </Paper>
  )
}
