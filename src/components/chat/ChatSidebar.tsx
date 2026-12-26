import { useState, useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import {
  ActionIcon,
  Avatar,
  Box,
  CloseButton,
  Group,
  Menu,
  SegmentedControl,
  Stack,
  Text,
  TextInput,
  ThemeIcon,
  Title,
  UnstyledButton,
} from '@mantine/core'
import { IconBellOff, IconChecks, IconDots, IconEdit, IconSearch } from '@tabler/icons-react'
import { useInfiniteConversationsQuery } from '@/hooks/queries/useMessengerQuery'
import { QueryFeedback } from '@/components/social/QueryFeedback'
import { LoadMore } from '@/components/social/LoadMore'
import { formatDateTime } from '@/utils/date'
import type { ConversationDto } from '@/types'
import layout from '@/styles/layout.module.css'
import classes from './chat.module.css'

interface ChatSidebarProps {
  activeId?: number
  onSelectConversation: (id: number) => void
  onOpenNewChat: () => void
}

function renderStatusIndicator(hasUnread: boolean, isMuted?: boolean) {
  if (hasUnread) {
    return <Box className={classes.chatUnreadDot} aria-hidden="true" />
  }
  if (isMuted) {
    return (
      <ThemeIcon variant="transparent" color="neutral" size="xs" className={layout.shrink0}>
        <IconBellOff size={13} />
      </ThemeIcon>
    )
  }
  return null
}

export function ChatSidebar({
  activeId,
  onSelectConversation,
  onOpenNewChat,
}: Readonly<ChatSidebarProps>) {
  const { t } = useTranslation('chat')
  const [search, setSearch] = useState('')
  const [tab, setTab] = useState<'ALL' | 'UNREAD' | 'GROUP'>('ALL')

  const query = useInfiniteConversationsQuery()

  const filteredConversations = useMemo(() => {
    const conversations = query.data?.pages.flatMap((page) => page.items ?? []) ?? []
    return conversations.filter((c) => {
      if (tab === 'UNREAD' && (!c.unread_count || c.unread_count === 0)) return false
      if (tab === 'GROUP' && c.type !== 'GROUP') return false
      if (search.trim()) {
        const q = search.trim().toLowerCase()
        return (
          (c.display_name || '').toLowerCase().includes(q) ||
          (c.last_message?.content || '').toLowerCase().includes(q)
        )
      }
      return true
    })
  }, [query.data, tab, search])

  function renderSnippet(c: ConversationDto) {
    if (!c.last_message) return t('noMessagesShort')
    if (c.last_message.message_type === 'IMAGE') {
      return t('sentImage')
    }
    return c.last_message.content || ''
  }

  return (
    <Box component="aside" aria-label={t('messengerTitle')} className={classes.chatSidebar}>
      <Box component="header" px="sm" pt="sm" pb="xs" className={layout.shrink0}>
        <Group justify="space-between" gap="xs" wrap="nowrap">
          <Title order={1} size="h3">
            {t('messengerTitle')}
          </Title>
          <Group gap={4} wrap="nowrap">
            <Menu position="bottom-end" shadow="md" width={220}>
              <Menu.Target>
                <ActionIcon
                  variant="subtle"
                  color="neutral"
                  size="lg"
                  radius="xl"
                  aria-label={t('options')}
                >
                  <IconDots size={18} />
                </ActionIcon>
              </Menu.Target>
              <Menu.Dropdown>
                <Menu.Item leftSection={<IconChecks size={16} />}>{t('markAllAsRead')}</Menu.Item>
              </Menu.Dropdown>
            </Menu>
            <ActionIcon
              variant="subtle"
              color="neutral"
              size="lg"
              radius="xl"
              onClick={onOpenNewChat}
              aria-label={t('newMessage')}
            >
              <IconEdit size={18} />
            </ActionIcon>
          </Group>
        </Group>
      </Box>

      <Box px="sm" py="xs" className={layout.shrink0}>
        <TextInput
          type="search"
          value={search}
          onChange={(e) => setSearch(e.currentTarget.value)}
          placeholder={t('searchMessenger')}
          aria-label={t('searchMessenger')}
          radius="xl"
          leftSection={<IconSearch size={16} />}
          rightSection={
            search ? (
              <CloseButton size="sm" onClick={() => setSearch('')} aria-label={t('close')} />
            ) : null
          }
        />
      </Box>

      <Box px="sm" py="xs" className={layout.shrink0}>
        <SegmentedControl
          fullWidth
          value={tab}
          onChange={(val) => setTab(val as 'ALL' | 'UNREAD' | 'GROUP')}
          data={[
            { value: 'ALL', label: t('filterAll') },
            { value: 'UNREAD', label: t('filterUnread') },
            { value: 'GROUP', label: t('filterGroups') },
          ]}
        />
      </Box>

      <Box component="nav" aria-label={t('conversationList')} className={classes.chatSidebarNav}>
        {query.isPending || (query.isError && !query.data) ? (
          <QueryFeedback pending={query.isPending} error={query.error} onRetry={query.refetch} />
        ) : null}
        {filteredConversations.length > 0 ? (
          filteredConversations.map((c) => {
            const cid = c.conversation_id ?? 0
            const isActive = activeId === cid
            const hasUnread = (c.unread_count ?? 0) > 0
            const name = c.display_name || 'Đoạn chat'
            const timestamp = c.last_message?.created_at || c.updated_at

            return (
              <UnstyledButton
                key={cid}
                onClick={() => onSelectConversation(cid)}
                className={classes.chatSidebarItem}
                mod={{ active: isActive }}
              >
                <Group gap="sm" wrap="nowrap" flex={1} miw={0}>
                  <Avatar
                    src={c.display_avatar_url ?? undefined}
                    name={name}
                    size="md"
                    color="brand"
                    className={layout.shrink0}
                  />
                  <Stack gap={2} flex={1} miw={0}>
                    <Text size="sm" fw={hasUnread ? 700 : 500} truncate="end">
                      {name}
                    </Text>
                    <Group justify="space-between" gap="xs" wrap="nowrap">
                      <Text
                        size="sm"
                        fw={hasUnread ? 600 : 400}
                        c={hasUnread ? undefined : 'dimmed'}
                        truncate="end"
                      >
                        {renderSnippet(c)}
                      </Text>
                      {renderStatusIndicator(hasUnread, c.muted)}
                    </Group>
                    {timestamp ? (
                      <Text component="time" dateTime={timestamp} size="xs" c="dimmed">
                        {formatDateTime(timestamp)}
                      </Text>
                    ) : null}
                  </Stack>
                </Group>
              </UnstyledButton>
            )
          })
        ) : query.isSuccess ? (
          <Text ta="center" py="xl" size="sm" c="dimmed">
            {t('noConversations')}
          </Text>
        ) : null}
        <LoadMore query={query} />
      </Box>
    </Box>
  )
}
