import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import {
  ActionIcon,
  Anchor,
  Avatar,
  Badge,
  Box,
  Button,
  Card,
  Divider,
  Group,
  SimpleGrid,
  Stack,
  Text,
} from '@mantine/core'
import {
  IconCheck,
  IconLockOpen,
  IconMessage,
  IconUserMinus,
  IconUserOff,
  IconX,
} from '@tabler/icons-react'
import type { ConnectionEntry, ConnectionTab } from '@/queries/useSocialListsQuery'
import interactions from '@/styles/interactions.module.css'

export type ConnectionAction =
  | 'accept'
  | 'decline'
  | 'cancelSent'
  | 'unfriend'
  | 'unblock'
  | 'unfollow'

export function ConnectionCard({
  entry,
  tab,
  busy,
  onAction,
}: Readonly<{
  entry: ConnectionEntry
  tab: ConnectionTab
  busy: boolean
  onAction: (action: ConnectionAction, id: number) => void
}>) {
  const { t } = useTranslation()
  const person = entry.requester ?? entry.receiver ?? entry
  if (!person.user_id) return null

  return (
    <Card
      component="article"
      withBorder
      padding="md"
      className={interactions.interactiveCard}
    >
      <Stack gap="sm" h="100%" justify="space-between">
        <Group component="header" gap="sm" wrap="nowrap" align="center">
          <Avatar
            src={person.avatar_url || undefined}
            name={person.full_name ?? t('social.member')}
            size="md"
            color={tab === 'BLOCKED' ? 'neutral' : 'brand'}
          />
          <Stack gap={2} flex={1} miw={0}>
            <Anchor
              component={Link}
              to={`/profile/${person.user_id}`}
              viewTransition
              fw={700}
              size="sm"
              truncate
            >
              {person.full_name ?? t('social.member')}
            </Anchor>
            <Text size="xs" c="dimmed" truncate>
              {entry.mutual_friends_count
                ? t('social.mutualFriends', { count: entry.mutual_friends_count })
                : t(`social.connectionStatus.${tab}`)}
            </Text>
          </Stack>
        </Group>

        <Stack gap="xs">
          <Divider />
          <Group component="footer" gap="xs" wrap="wrap" align="center">
            {tab === 'RECEIVED' ? (
              <>
                <Button
                  disabled={busy}
                  size="sm"
                  color="brand"
                  flex={1}
                  leftSection={<IconCheck size={14} />}
                  onClick={() => onAction('accept', person.user_id!)}
                >
                  {t('profile.accept_friend_request')}
                </Button>
                <Button
                  disabled={busy}
                  variant="default"
                  size="sm"
                  flex={1}
                  leftSection={<IconX size={14} />}
                  onClick={() => onAction('decline', person.user_id!)}
                >
                  {t('profile.decline_friend_request')}
                </Button>
              </>
            ) : tab === 'BLOCKED' ? (
              <Button
                disabled={busy}
                variant="default"
                size="sm"
                leftSection={<IconLockOpen size={14} />}
                onClick={() => onAction('unblock', person.user_id!)}
              >
                {t('profile.unblock_user')}
              </Button>
            ) : tab === 'SENT' ? (
              <Group gap="xs" justify="space-between" flex={1} wrap="wrap">
                <Badge color="neutral" variant="light" size="sm">
                  {t('social.pendingConnection')}
                </Badge>
                <Button
                  disabled={busy}
                  variant="light"
                  color="danger"
                  size="sm"
                  leftSection={<IconX size={14} />}
                  onClick={() => onAction('cancelSent', person.user_id!)}
                >
                  {t('profile.cancelSentRequest')}
                </Button>
              </Group>
            ) : (
              <Button
                component={Link}
                to={`/messages?userId=${person.user_id}`}
                variant="light"
                color="brand"
                size="sm"
                flex={1}
                leftSection={<IconMessage size={14} />}
              >
                {t('profile.message_integration')}
              </Button>
            )}
            {tab === 'FRIENDS' ? (
              <ActionIcon
                variant="subtle"
                color="danger"
                disabled={busy}
                size="lg"
                aria-label={t('social.unfriend')}
                onClick={() => onAction('unfriend', person.user_id!)}
              >
                <IconUserMinus size={16} />
              </ActionIcon>
            ) : null}
            {tab === 'FOLLOWING' ? (
              <Button
                variant="subtle"
                color="neutral"
                disabled={busy}
                size="sm"
                leftSection={<IconUserOff size={16} />}
                onClick={() => onAction('unfollow', person.user_id!)}
              >
                {t('social.unfollow')}
              </Button>
            ) : null}
          </Group>
        </Stack>
      </Stack>
    </Card>
  )
}

export function ConnectionGrid({
  entries,
  tab,
  busy,
  onAction,
}: Readonly<{
  entries: ConnectionEntry[]
  tab: ConnectionTab
  busy: boolean
  onAction: (action: ConnectionAction, id: number) => void
}>) {
  return (
    <Box component="section">
      <SimpleGrid
        cols={tab === 'FRIENDS' ? { base: 1, sm: 2, lg: 3 } : { base: 1, sm: 2 }}
        spacing="sm"
      >
        {entries.map((entry) => (
          <ConnectionCard
            key={entry.user_id ?? entry.requester?.user_id ?? entry.receiver?.user_id}
            entry={entry}
            tab={tab}
            busy={busy}
            onAction={onAction}
          />
        ))}
      </SimpleGrid>
    </Box>
  )
}
