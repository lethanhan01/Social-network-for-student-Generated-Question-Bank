import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { IconUserPlus, IconUsers } from '@tabler/icons-react'
import {
  Avatar,
  Badge,
  Button,
  Divider,
  Group,
  Stack,
  Text,
  ThemeIcon,
  Title,
  UnstyledButton,
} from '@mantine/core'
import interactions from '@/styles/interactions.module.css'
import classes from './social.module.css'
import type { FriendDto } from '@/types/relationship.types'

interface SocialRightSidebarProps {
  friends?: FriendDto[]
}

export function SocialRightSidebar({ friends = [] }: Readonly<SocialRightSidebarProps>) {
  const { t } = useTranslation()

  return (
    <Stack gap="md">
      <Stack component="section" gap="xs" p="xs">
        <Group component="header" justify="space-between" gap="xs" wrap="nowrap">
          <Group gap="xs" wrap="nowrap">
            <ThemeIcon variant="transparent" color="brand" size="sm">
              <IconUsers size={18} aria-hidden="true" />
            </ThemeIcon>
            <Title order={4} size="sm" fw={700}>
              {t('social.connectionsTitle')}
            </Title>
          </Group>
          <Badge variant="outline" color="neutral" size="sm">
            {friends.length} {t('friends.friendCountUnit')}
          </Badge>
        </Group>

        <Divider />

        {friends.length > 0 ? (
          <Stack component="section" aria-label="Danh sách bạn bè" gap={4}>
            {friends.slice(0, 8).map((friend) => {
              const name = friend.full_name || 'Bạn học SQB'
              const initials = name.trim().charAt(0).toUpperCase()
              return (
                <UnstyledButton
                  key={friend.user_id}
                  component={Link}
                  to={`/profile/${friend.user_id}`}
                  className={`${classes.friendItem} ${interactions.hoverRow}`}
                >
                  <Avatar
                    src={friend.avatar_url || undefined}
                    alt={name}
                    size="sm"
                    color="brand"
                    radius="xl"
                  >
                    {initials}
                  </Avatar>
                  <Stack gap={0} flex={1} miw={0}>
                    <Text size="sm" fw={600} truncate="end">
                      {name}
                    </Text>
                    <Text size="xs" c="dimmed" truncate="end">
                      {friend.mutual_friends_count
                        ? `${friend.mutual_friends_count} ${t('friends.mutualCount')}`
                        : t('friends.connected')}
                    </Text>
                  </Stack>
                </UnstyledButton>
              )
            })}

            <Button
              component={Link}
              to="/friends"
              variant="outline"
              color="neutral"
              size="sm"
              fullWidth
              mih={44}
              mt="xs"
            >
              {t('friends.viewAll')}
            </Button>
          </Stack>
        ) : (
          <Stack align="center" gap="xs" py="md">
            <ThemeIcon variant="light" color="neutral" size="lg" radius="xl">
              <IconUserPlus size={18} aria-hidden="true" />
            </ThemeIcon>
            <Text size="xs" c="dimmed" ta="center">
              {t('friends.empty')}
            </Text>
            <Button
              component={Link}
              to="/friends"
              variant="outline"
              color="neutral"
              size="sm"
              fullWidth
              mih={44}
            >
              {t('friends.findFriends')}
            </Button>
          </Stack>
        )}
      </Stack>
    </Stack>
  )
}
