import { memo, useDeferredValue, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import {
  ActionIcon,
  Avatar,
  Badge,
  Box,
  Button,
  CloseButton,
  Group,
  Indicator,
  SegmentedControl,
  Stack,
  Text,
  TextInput,
  ThemeIcon,
  Title,
  Tooltip,
  UnstyledButton,
} from '@mantine/core'
import { IconBellOff, IconEdit, IconMailOpened, IconSearch, IconUsers } from '@tabler/icons-react'
import { useInfiniteConversationsQuery } from '@/queries/useMessengerQuery'
import { createVietnameseMatcher } from '@/utils/vietnamese-search'
import {
  useConversationsPresenceQuery,
  useGroupInvitationsQuery,
} from '@/queries/useChatQuery'
import { QueryFeedback } from '@/components/social/QueryFeedback'
import { LoadMore } from '@/components/social/LoadMore'
import { formatDateTime } from '@/utils/date'
import type { ConversationDto } from '@/types'
import layout from '@/styles/layout.module.css'
import { formatChatShortTime, normalizeAvatarUrl } from './chat-utils'
import { GroupInvitationsModal } from './GroupInvitationsModal'
import classes from './chat.module.css'

interface ChatSidebarProps {
  activeId?: number
  onSelectConversation: (id: number) => void
  onOpenNewChat: () => void
}

function renderStatusIndicator(unreadCount: number, isMuted?: boolean) {
  if (unreadCount > 0) {
    return (
      <Badge color="brand" variant="filled" size="xs" circle={unreadCount < 10} className={layout.shrink0}>
        {unreadCount > 99 ? '99+' : unreadCount}
      </Badge>
    )
  }
  if (isMuted) {
    return (
      <ThemeIcon variant="transparent" color="neutral" size="xs" className={layout.shrink0}>
        <IconBellOff size={13} aria-hidden="true" />
      </ThemeIcon>
    )
  }
  return null
}

function ConversationAvatar({
  conversation,
  cid,
  name,
  isOnline,
  onlineLabel,
}: Readonly<{
  conversation: ConversationDto
  cid: number
  name: string
  isOnline: boolean
  onlineLabel: string
}>) {
  const avatarSrc = normalizeAvatarUrl(conversation.display_avatar_url)
  const avatarNode = (
    <Avatar
      key={avatarSrc ?? cid}
      src={avatarSrc}
      alt=""
      name={name}
      size="md"
      color="brand"
      className={layout.shrink0}
    />
  )

  if (conversation.type === 'GROUP') {
    return (
      <Indicator
        inline
        size={18}
        offset={4}
        position="bottom-end"
        color="neutral"
        withBorder
        label={<IconUsers size={10} aria-hidden="true" />}
        className={layout.shrink0}
      >
        {avatarNode}
      </Indicator>
    )
  }

  if (conversation.type === 'DIRECT' && isOnline) {
    return (
      <Indicator
        inline
        size={10}
        offset={4}
        position="bottom-end"
        color="success"
        withBorder
        className={layout.shrink0}
        aria-label={onlineLabel}
      >
        {avatarNode}
      </Indicator>
    )
  }

  return avatarNode
}

function ChatSidebarEmptyState({
  hasActiveFilter,
  onClearFilter,
}: Readonly<{
  hasActiveFilter: boolean
  onClearFilter: () => void
}>) {
  const { t } = useTranslation('chat')
  return (
    <Stack align="center" gap="xs" py="xl" px="sm" ta="center">
      <Text size="sm" c="dimmed">
        {hasActiveFilter ? t('noFilterMatch') : t('noConversations')}
      </Text>
      {hasActiveFilter ? (
        <Button variant="subtle" color="brand" size="xs" onClick={onClearFilter}>
          {t('clearFilter')}
        </Button>
      ) : null}
    </Stack>
  )
}

export const ChatSidebar = memo(function ChatSidebar({
  activeId,
  onSelectConversation,
  onOpenNewChat,
}: Readonly<ChatSidebarProps>) {
  const { t } = useTranslation('chat')
  const [search, setSearch] = useState('')
  const deferredSearch = useDeferredValue(search)
  const [tab, setTab] = useState<'ALL' | 'UNREAD' | 'GROUP'>('ALL')
  const [invitesOpen, setInvitesOpen] = useState(false)

  const query = useInfiniteConversationsQuery()
  const invitationsQuery = useGroupInvitationsQuery({ limit: 20 })
  const inviteCount = invitationsQuery.data?.items?.length ?? 0

  const allConversations = useMemo(
    () => query.data?.pages.flatMap((page) => page.items ?? []) ?? [],
    [query.data]
  )

  const directConversationIds = useMemo(
    () =>
      allConversations
        .filter((c) => c.type === 'DIRECT' && c.conversation_id != null)
        .map((c) => c.conversation_id!)
        .sort((a, b) => a - b),
    [allConversations]
  )

  const presenceQuery = useConversationsPresenceQuery(directConversationIds)

  const presenceMap = useMemo(
    () =>
      new Map(
        (presenceQuery.data ?? []).map((p) => [p.conversation_id, Boolean(p.active)])
      ),
    [presenceQuery.data]
  )

  const unreadConversationsCount = useMemo(
    () => allConversations.filter((c) => (c.unread_count ?? 0) > 0).length,
    [allConversations]
  )

  const filteredConversations = useMemo(() => {
    const trimmed = deferredSearch.trim()
    const matches = trimmed ? createVietnameseMatcher(trimmed) : null
    return allConversations.filter((c) => {
      if (tab === 'UNREAD' && (!c.unread_count || c.unread_count === 0)) return false
      if (tab === 'GROUP' && c.type !== 'GROUP') return false
      if (matches) {
        return matches(c.display_name) || matches(c.last_message?.content)
      }
      return true
    })
  }, [allConversations, tab, deferredSearch])

  const hasActiveFilter = Boolean(search.trim()) || tab !== 'ALL'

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
          <Group gap="xs" wrap="nowrap">
            <Tooltip label={t('groupInvitations.title')} withArrow>
              <Indicator disabled={inviteCount === 0} label={inviteCount} size={16} color="danger">
                <ActionIcon
                  variant="subtle"
                  color="neutral"
                  size="lg"
                  onClick={() => setInvitesOpen(true)}
                  aria-label={t('groupInvitations.title')}
                >
                  <IconMailOpened size={18} />
                </ActionIcon>
              </Indicator>
            </Tooltip>
            <Tooltip label={t('newMessage')} withArrow>
              <ActionIcon
                variant="subtle"
                color="neutral"
                size="lg"
                onClick={onOpenNewChat}
                aria-label={t('newMessage')}
              >
                <IconEdit size={18} />
              </ActionIcon>
            </Tooltip>
          </Group>
        </Group>
      </Box>

      <Box px="sm" py="xs" className={layout.shrink0}>
        <TextInput
          type="search"
          value={search}
          onChange={(e) => setSearch(e.currentTarget.value)}
          placeholder={t('searchConversations')}
          aria-label={t('searchConversations')}
          leftSection={<IconSearch size={16} aria-hidden="true" />}
          rightSection={
            search ? (
              <CloseButton size="sm" onClick={() => setSearch('')} aria-label={t('close')} />
            ) : null
          }
        />
      </Box>

      <Box px="sm" pb="xs" className={layout.shrink0}>
        <SegmentedControl
          fullWidth
          size="xs"
          value={tab}
          onChange={(val) => setTab(val as 'ALL' | 'UNREAD' | 'GROUP')}
          data={[
            { value: 'ALL', label: t('filterAll') },
            {
              value: 'UNREAD',
              label:
                unreadConversationsCount > 0
                  ? `${t('filterUnread')} (${unreadConversationsCount})`
                  : t('filterUnread'),
            },
            { value: 'GROUP', label: t('filterGroups') },
          ]}
        />
      </Box>

      <Box component="nav" aria-label={t('conversationList')} className={classes.chatSidebarNav}>
        {query.isPending || (query.isError && !query.data) ? (
          <QueryFeedback pending={query.isPending} error={query.error} onRetry={query.refetch} />
        ) : null}
        {filteredConversations.map((c) => {
          const cid = c.conversation_id ?? 0
          const isActive = activeId === cid
          const unreadCount = c.unread_count ?? 0
          const hasUnread = unreadCount > 0
          const name = c.display_name || t('messengerTitle')
          const timestamp = c.last_message?.created_at || c.updated_at
          const shortTime = formatChatShortTime(timestamp)
          const isOnline = presenceMap.get(cid) === true

          return (
            <UnstyledButton
              key={cid}
              onClick={() => onSelectConversation(cid)}
              className={classes.chatSidebarItem}
              mod={{ active: isActive }}
              aria-current={isActive ? 'page' : undefined}
            >
              <Group gap="sm" wrap="nowrap" flex={1} miw={0}>
                <ConversationAvatar
                  conversation={c}
                  cid={cid}
                  name={name}
                  isOnline={isOnline}
                  onlineLabel={t('presence.online')}
                />
                <Stack gap={2} flex={1} miw={0}>
                  <Group justify="space-between" gap="xs" wrap="nowrap">
                    <Text
                      size="sm"
                      fw={hasUnread ? 700 : 600}
                      c={isActive ? 'brand' : undefined}
                      truncate="end"
                      title={name}
                    >
                      {name}
                    </Text>
                    {timestamp && shortTime ? (
                      <Tooltip label={formatDateTime(timestamp)} openDelay={400}>
                        <Text
                          component="time"
                          dateTime={timestamp}
                          size="xs"
                          c={isActive ? undefined : 'dimmed'}
                          className={classes.chatTimestamp}
                        >
                          {shortTime}
                        </Text>
                      </Tooltip>
                    ) : null}
                  </Group>
                  <Group justify="space-between" gap="xs" wrap="nowrap">
                    <Text
                      size="xs"
                      fw={hasUnread ? 600 : 400}
                      c={hasUnread || isActive ? undefined : 'dimmed'}
                      truncate="end"
                    >
                      {renderSnippet(c)}
                    </Text>
                    {renderStatusIndicator(unreadCount, c.muted)}
                  </Group>
                </Stack>
              </Group>
            </UnstyledButton>
          )
        })}
        {filteredConversations.length === 0 && query.isSuccess ? (
          <ChatSidebarEmptyState
            hasActiveFilter={hasActiveFilter}
            onClearFilter={() => {
              setSearch('')
              setTab('ALL')
            }}
          />
        ) : null}
        <LoadMore query={query} />
      </Box>

      <GroupInvitationsModal
        opened={invitesOpen}
        onClose={() => setInvitesOpen(false)}
        onAccepted={onSelectConversation}
      />
    </Box>
  )
})
