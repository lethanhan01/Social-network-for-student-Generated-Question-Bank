import { memo, useCallback, useEffect, useRef, useState, type RefObject } from 'react'
import { useTranslation } from 'react-i18next'
import {
  ActionIcon,
  Alert,
  Avatar,
  Badge,
  Box,
  Button,
  Center,
  Divider,
  Group,
  Image,
  Paper,
  Skeleton,
  Stack,
  Text,
  ThemeIcon,
} from '@mantine/core'
import { IconAlertCircle, IconArrowBackUp, IconArrowDown, IconTrash } from '@tabler/icons-react'
import type { MessageDto, ConversationDto } from '@/types'
import layout from '@/styles/layout.module.css'
import classes from './chat.module.css'

interface ChatMessageListProps {
  allMessages: MessageDto[]
  currentUserId?: number
  isLoading: boolean
  isError: boolean
  activeConv?: ConversationDto
  typingNames?: string
  messagesEndRef: RefObject<HTMLDivElement | null>
  onReply: (msg: MessageDto) => void
  onRecall: (msg: MessageDto) => void
  onRetry: () => void
  hasNextPage?: boolean
  isFetchingNextPage?: boolean
  onLoadMore?: () => void
  unreadCount?: number
}

interface MessageItemRowProps {
  msg: MessageDto
  isMe: boolean
  showUnreadDivider: boolean
  unreadDividerRef: RefObject<HTMLDivElement | null>
  onReply: (msg: MessageDto) => void
  onRecall: (msg: MessageDto) => void
}

const MessageItemRow = memo(function MessageItemRow({
  msg,
  isMe,
  showUnreadDivider,
  unreadDividerRef,
  onReply,
  onRecall,
}: Readonly<MessageItemRowProps>) {
  const { t } = useTranslation('chat')
  return (
    <Stack gap="sm">
      {showUnreadDivider ? (
        <Divider
          ref={unreadDividerRef}
          my="xs"
          label={
            <Badge color="brand" variant="light" size="xs">
              {t('unreadMessagesDivider')}
            </Badge>
          }
          labelPosition="center"
        />
      ) : null}
      <Box className={classes.chatMessageRow} mod={{ mine: isMe }}>
        {!isMe ? (
          <Avatar
            src={msg.avatar_url ?? undefined}
            name={msg.sender_name ?? 'User'}
            size="xs"
            color="neutral"
            mb={4}
            className={layout.shrink0}
          />
        ) : null}
        <Box className={classes.chatBubbleGroup}>
          {isMe ? (
            <Box className={classes.chatMessageActions}>
              <ActionIcon
                variant="subtle"
                color="neutral"
                size="sm"
                radius="xl"
                onClick={() => onReply(msg)}
                aria-label={t('reply')}
              >
                <IconArrowBackUp size={14} />
              </ActionIcon>
              {msg.message_id && msg.message_id > 0 ? (
                <ActionIcon
                  variant="subtle"
                  color="danger"
                  size="sm"
                  radius="xl"
                  onClick={() => onRecall(msg)}
                  aria-label={t('recallMessage')}
                >
                  <IconTrash size={14} />
                </ActionIcon>
              ) : null}
            </Box>
          ) : null}
          <Box className={classes.chatBubble} mod={{ mine: isMe }}>
            {msg.reply_to_message ? (
              <Paper className={classes.chatReplyQuote} shadow="none">
                <Text size="xs" c="inherit">
                  {msg.reply_to_message.content_preview || 'Tin nhắn'}
                </Text>
              </Paper>
            ) : null}
            {msg.revoked ? (
              <Text size="sm" fs="italic" c="inherit">
                {t('recalledNote')}
              </Text>
            ) : (
              <>
                {msg.media_urls?.[0] ? (
                  <Image src={msg.media_urls[0]} alt="Media" className={classes.chatMediaImage} />
                ) : null}
                <Text size="sm" c="inherit">
                  {msg.content}
                </Text>
              </>
            )}
          </Box>
          {!isMe ? (
            <Box className={classes.chatMessageActions}>
              <ActionIcon
                variant="subtle"
                color="neutral"
                size="sm"
                radius="xl"
                onClick={() => onReply(msg)}
                aria-label={t('reply')}
              >
                <IconArrowBackUp size={14} />
              </ActionIcon>
            </Box>
          ) : null}
        </Box>
      </Box>
    </Stack>
  )
})

export const ChatMessageList = memo(function ChatMessageList({
  allMessages,
  currentUserId,
  isLoading,
  isError,
  activeConv,
  typingNames,
  messagesEndRef,
  onReply,
  onRecall,
  onRetry,
  hasNextPage,
  isFetchingNextPage,
  onLoadMore,
  unreadCount,
}: Readonly<ChatMessageListProps>) {
  const { t } = useTranslation('chat')
  const topSentinelRef = useRef<HTMLDivElement>(null)
  const scrollContainerRef = useRef<HTMLDivElement>(null)
  const unreadDividerRef = useRef<HTMLDivElement>(null)
  const [showScrollBottom, setShowScrollBottom] = useState(false)

  const initialUnread = unreadCount ?? activeConv?.unread_count ?? 0
  const initialUnreadRef = useRef(initialUnread)
  const currentConvIdRef = useRef(activeConv?.conversation_id)
  const hasScrolledRef = useRef(false)
  const prevLengthRef = useRef(allMessages.length)

  if (currentConvIdRef.current !== activeConv?.conversation_id) {
    currentConvIdRef.current = activeConv?.conversation_id
    initialUnreadRef.current = initialUnread
    hasScrolledRef.current = false
  }

  const unreadIndex =
    initialUnreadRef.current > 0 && allMessages.length >= initialUnreadRef.current
      ? allMessages.length - initialUnreadRef.current
      : -1

  useEffect(() => {
    if (!hasNextPage || isFetchingNextPage || !onLoadMore) return
    const el = topSentinelRef.current
    if (!el) return
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          onLoadMore()
        }
      },
      { threshold: 0.1 }
    )
    observer.observe(el)
    return () => observer.disconnect()
  }, [hasNextPage, isFetchingNextPage, onLoadMore])

  useEffect(() => {
    if (allMessages.length === 0) return
    if (!hasScrolledRef.current) {
      if (initialUnreadRef.current > 0 && unreadDividerRef.current) {
        unreadDividerRef.current.scrollIntoView?.({ behavior: 'smooth', block: 'center' })
        setShowScrollBottom(true)
      } else {
        messagesEndRef.current?.scrollIntoView?.({ behavior: 'smooth' })
      }
      hasScrolledRef.current = true
    } else if (allMessages.length > prevLengthRef.current) {
      const container = scrollContainerRef.current
      const isNearBottom = container
        ? container.scrollHeight - container.scrollTop - container.clientHeight < 200
        : true
      const newestMsg = allMessages.at(-1)
      const newestSenderId = newestMsg?.sender_id != null ? Number(newestMsg.sender_id) : undefined
      const isNewestMine =
        currentUserId != null && Number.isFinite(currentUserId) && newestSenderId === currentUserId
      if (isNearBottom || isNewestMine) {
        messagesEndRef.current?.scrollIntoView?.({ behavior: 'smooth' })
      } else {
        setShowScrollBottom(true)
      }
    }
    prevLengthRef.current = allMessages.length
  }, [allMessages, currentUserId, messagesEndRef])

  const handleScroll = useCallback((e: React.UIEvent<HTMLDivElement>) => {
    const el = e.currentTarget
    const isNearBottom = el.scrollHeight - el.scrollTop - el.clientHeight < 120
    setShowScrollBottom((prev) => (prev === !isNearBottom ? prev : !isNearBottom))
  }, [])

  const scrollToBottom = useCallback(() => {
    messagesEndRef.current?.scrollIntoView?.({ behavior: 'smooth' })
    setShowScrollBottom(false)
  }, [messagesEndRef])

  if (isLoading && allMessages.length === 0) {
    return (
      <Stack flex={1} p="md" gap="md">
        <Group align="flex-end" gap="xs">
          <Skeleton height={28} circle />
          <Skeleton height={40} width="45%" radius="lg" />
        </Group>
        <Group justify="flex-end">
          <Skeleton height={48} width="55%" radius="lg" />
        </Group>
        <Group align="flex-end" gap="xs">
          <Skeleton height={28} circle />
          <Skeleton height={32} width="35%" radius="lg" />
        </Group>
      </Stack>
    )
  }

  if (isError && allMessages.length === 0) {
    return (
      <Center flex={1} p="lg">
        <Stack align="center" gap="sm" ta="center" maw={360}>
          <ThemeIcon color="danger" variant="light" size="xl" radius="xl">
            <IconAlertCircle size={24} />
          </ThemeIcon>
          <Text size="sm" fw={500}>
            {t('loadError')}
          </Text>
          <Text size="xs" c="dimmed">
            {t('loadErrorDesc')}
          </Text>
          <Button variant="default" size="sm" onClick={onRetry}>
            {t('retry')}
          </Button>
        </Stack>
      </Center>
    )
  }

  if (allMessages.length === 0) {
    return (
      <Center flex={1} p="lg">
        <Stack align="center" gap="sm" ta="center">
          <Avatar
            src={activeConv?.display_avatar_url ?? undefined}
            name={activeConv?.display_name ?? 'Chat'}
            size="lg"
            color="brand"
          />
          <Stack gap={4}>
            <Text fw={600} size="md">
              {activeConv?.display_name}
            </Text>
            <Text size="xs" c="dimmed">
              {t('noMessagesDesc')}
            </Text>
          </Stack>
        </Stack>
      </Center>
    )
  }

  return (
    <Box className={classes.chatListWrapper}>
      <Box ref={scrollContainerRef} onScroll={handleScroll} className={classes.chatScrollContainer}>
        <Box ref={topSentinelRef} />
        {hasNextPage ? (
          <Center pb="xs">
            <Button
              variant="subtle"
              color="neutral"
              size="xs"
              onClick={onLoadMore}
              loading={isFetchingNextPage}
            >
              {t('loadOlder')}
            </Button>
          </Center>
        ) : null}
        {isError ? (
          <Alert color="warning" variant="light" icon={<IconAlertCircle size={16} />} py="xs">
            {t('offlineCachedNote')}
          </Alert>
        ) : null}
        {allMessages.map((msg, idx) => {
          const msgSenderId = msg.sender_id != null ? Number(msg.sender_id) : undefined
          const isMe =
            currentUserId != null && Number.isFinite(currentUserId) && msgSenderId === currentUserId
          return (
            <MessageItemRow
              key={msg.message_id}
              msg={msg}
              isMe={isMe}
              showUnreadDivider={idx === unreadIndex}
              unreadDividerRef={unreadDividerRef}
              onReply={onReply}
              onRecall={onRecall}
            />
          )
        })}
        {typingNames ? (
          <Text size="xs" c="dimmed" fs="italic">
            {t('typing', { name: typingNames })}
          </Text>
        ) : null}
        <Box ref={messagesEndRef} />
      </Box>
      {showScrollBottom ? (
        <ActionIcon
          variant="default"
          size="xl"
          radius="xl"
          onClick={scrollToBottom}
          aria-label={t('scrollToBottom')}
          className={classes.chatScrollBottomBtn}
        >
          <IconArrowDown size={18} />
          {initialUnreadRef.current > 0 ? (
            <Badge
              color="brand"
              variant="filled"
              size="xs"
              circle
              className={classes.chatUnreadCountBadge}
            >
              {initialUnreadRef.current}
            </Badge>
          ) : null}
        </ActionIcon>
      ) : null}
    </Box>
  )
})
