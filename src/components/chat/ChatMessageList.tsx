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
  Modal,
  Skeleton,
  Stack,
  Text,
  ThemeIcon,
  Tooltip,
  UnstyledButton,
} from '@mantine/core'
import {
  IconAlertCircle,
  IconArrowBackUp,
  IconArrowDown,
  IconCopy,
  IconDownload,
  IconTrash,
} from '@tabler/icons-react'
import { formatDateTime } from '@/utils/date'
import { toast } from '@/lib/toast'
import type { MessageDto, ConversationDto } from '@/types'
import layout from '@/styles/layout.module.css'
import {
  formatDateDividerLabel,
  getBubbleGroupPosition,
  isEmojiOnlyMessage,
  isSameLocalDay,
  normalizeAvatarUrl,
  shouldGroupMessages,
  type BubbleGroupPosition,
} from './chat-utils'
import classes from './chat.module.css'

const HIGHLIGHT_DURATION_MS = 1600

function scrollContainerTo(container: HTMLElement | null, top: number, smooth: boolean) {
  if (!container) return
  if (typeof container.scrollTo === 'function') {
    container.scrollTo({ top, behavior: smooth ? 'smooth' : 'auto' })
  } else {
    container.scrollTop = top
  }
}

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
  isGroupChat: boolean
  groupedWithPrev: boolean
  groupedWithNext: boolean
  groupPos: BubbleGroupPosition
  dateLabel: string | null
  showUnreadDivider: boolean
  isHighlighted: boolean
  unreadDividerRef: RefObject<HTMLDivElement | null>
  onReply: (msg: MessageDto) => void
  onRecall: (msg: MessageDto) => void
  onCopy: (content: string) => void
  onJumpToMessage: (messageId: number) => void
  onPreviewImage: (url: string) => void
}

const MessageItemRow = memo(function MessageItemRow({
  msg,
  isMe,
  isGroupChat,
  groupedWithPrev,
  groupedWithNext,
  groupPos,
  dateLabel,
  showUnreadDivider,
  isHighlighted,
  unreadDividerRef,
  onReply,
  onRecall,
  onCopy,
  onJumpToMessage,
  onPreviewImage,
}: Readonly<MessageItemRowProps>) {
  const { t } = useTranslation('chat')
  const hasMedia = Boolean(msg.media_urls?.[0])
  const hasReply = Boolean(msg.reply_to_message)
  const isRevoked = Boolean(msg.revoked)
  const isOptimistic = msg.message_id != null && msg.message_id < 0
  const trimmedContent = msg.content?.trim() ?? ''
  const isDefaultImageCaption =
    hasMedia &&
    (trimmedContent === t('sentImage') ||
      trimmedContent === t('imageAttachment') ||
      trimmedContent === 'đã gửi một ảnh' ||
      trimmedContent === '画像を送信しました')
  const showTextContent = Boolean(msg.content) && !isDefaultImageCaption
  const isEmojiOnly = !isRevoked && isEmojiOnlyMessage(msg.content, hasMedia, hasReply)
  const showSenderName = isGroupChat && !isMe && !groupedWithPrev && Boolean(msg.sender_name)
  const showAvatar = !isMe && !groupedWithNext
  const avatarSrc = normalizeAvatarUrl(msg.avatar_url)
  const canCopy = !isRevoked && showTextContent && Boolean(trimmedContent)
  const canRecall = isMe && !isRevoked && Boolean(msg.message_id && msg.message_id > 0)
  const timestampTooltip = msg.created_at ? formatDateTime(msg.created_at) : ''

  const actionsNode = !isRevoked ? (
    <Box className={classes.chatMessageActions}>
      <Tooltip label={t('reply')} openDelay={300}>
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
      </Tooltip>
      {canCopy ? (
        <Tooltip label={t('copyMessage')} openDelay={300}>
          <ActionIcon
            variant="subtle"
            color="neutral"
            size="sm"
            radius="xl"
            onClick={() => onCopy(msg.content ?? '')}
            aria-label={t('copyMessage')}
          >
            <IconCopy size={14} />
          </ActionIcon>
        </Tooltip>
      ) : null}
      {canRecall ? (
        <Tooltip label={t('recallMessage')} openDelay={300}>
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
        </Tooltip>
      ) : null}
    </Box>
  ) : null

  const bubbleContent = (
    <Box
      className={classes.chatBubble}
      mod={{
        mine: isMe,
        'group-pos': groupPos,
        revoked: isRevoked,
        'emoji-only': isEmojiOnly,
        optimistic: isOptimistic,
      }}
    >
      {!isRevoked && msg.reply_to_message ? (
        <UnstyledButton
          className={classes.chatReplyQuoteBtn}
          onClick={() => {
            if (msg.reply_to_message?.message_id) {
              onJumpToMessage(msg.reply_to_message.message_id)
            }
          }}
        >
          {msg.reply_to_message.sender_name ? (
            <Text size="xs" fw={600} c="inherit" truncate="end">
              {msg.reply_to_message.sender_name}
            </Text>
          ) : null}
          <Text size="xs" c="inherit" truncate="end">
            {msg.reply_to_message.content_preview || t('recalledNote')}
          </Text>
        </UnstyledButton>
      ) : null}

      {isRevoked ? (
        <Text size="sm" fs="italic" c="inherit">
          {t('recalledNote')}
        </Text>
      ) : (
        <>
          {msg.media_urls?.[0] ? (
            <UnstyledButton
              className={classes.chatMediaTrigger}
              onClick={() => onPreviewImage(msg.media_urls?.[0] ?? '')}
              aria-label={t('viewImage')}
            >
              <Image
                src={msg.media_urls[0]}
                alt={t('imageAttachment')}
                className={classes.chatMediaImage}
              />
            </UnstyledButton>
          ) : null}
          {showTextContent ? (
            <Text size={isEmojiOnly ? undefined : 'sm'} c="inherit">
              {msg.content}
              {msg.edited ? (
                <Text component="span" size="xs" c="inherit" fs="italic" ml={6}>
                  ({t('edited')})
                </Text>
              ) : null}
            </Text>
          ) : null}
        </>
      )}
    </Box>
  )

  return (
    <Box className={classes.chatMessageItem} mod={{ grouped: groupedWithPrev && !dateLabel && !showUnreadDivider }}>
      {dateLabel ? (
        <Divider
          my="sm"
          label={
            <Text size="xs" c="dimmed" fw={500}>
              {dateLabel}
            </Text>
          }
          labelPosition="center"
        />
      ) : null}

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

      {showSenderName ? (
        <Text size="xs" c="dimmed" fw={500} className={classes.chatSenderName}>
          {msg.sender_name}
        </Text>
      ) : null}

      <Box
        className={classes.chatMessageRow}
        data-message-id={msg.message_id}
        mod={{ mine: isMe, highlighted: isHighlighted }}
      >
        {!isMe ? (
          <Box className={classes.chatAvatarSlot}>
            {showAvatar ? (
              <Avatar
                key={avatarSrc ?? msg.sender_id ?? msg.message_id}
                src={avatarSrc}
                alt=""
                name={msg.sender_name ?? 'User'}
                size="sm"
                color="neutral"
                className={layout.shrink0}
              />
            ) : null}
          </Box>
        ) : null}

        <Box className={classes.chatBubbleGroup}>
          {isMe ? actionsNode : null}
          {timestampTooltip ? (
            <Tooltip
              label={timestampTooltip}
              openDelay={350}
              position={isMe ? 'left' : 'right'}
              withArrow
            >
              {bubbleContent}
            </Tooltip>
          ) : (
            bubbleContent
          )}
          {!isMe ? actionsNode : null}
        </Box>
      </Box>
    </Box>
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
  const [highlightedMessageId, setHighlightedMessageId] = useState<number | null>(null)
  const [previewImageUrl, setPreviewImageUrl] = useState<string | null>(null)
  const highlightTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const initialUnread = unreadCount ?? activeConv?.unread_count ?? 0
  const initialUnreadRef = useRef(initialUnread)
  const currentConvIdRef = useRef(activeConv?.conversation_id)
  const hasScrolledRef = useRef(false)
  const prevLengthRef = useRef(allMessages.length)
  const prevLastIdRef = useRef(allMessages.at(-1)?.message_id)
  const prevScrollHeightRef = useRef(0)

  if (currentConvIdRef.current !== activeConv?.conversation_id) {
    currentConvIdRef.current = activeConv?.conversation_id
    initialUnreadRef.current = initialUnread
    hasScrolledRef.current = false
    prevLengthRef.current = 0
    prevLastIdRef.current = undefined
    prevScrollHeightRef.current = 0
  }

  const unreadIndex =
    initialUnreadRef.current > 0 && allMessages.length >= initialUnreadRef.current
      ? allMessages.length - initialUnreadRef.current
      : -1

  useEffect(() => {
    return () => {
      if (highlightTimerRef.current) clearTimeout(highlightTimerRef.current)
    }
  }, [])

  const triggerLoadMore = useCallback(() => {
    const container = scrollContainerRef.current
    if (container) {
      prevScrollHeightRef.current = container.scrollHeight
    }
    onLoadMore?.()
  }, [onLoadMore])

  useEffect(() => {
    if (!hasNextPage || isFetchingNextPage || !onLoadMore) return
    const el = topSentinelRef.current
    if (!el) return
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          triggerLoadMore()
        }
      },
      { threshold: 0.1 }
    )
    observer.observe(el)
    return () => observer.disconnect()
  }, [hasNextPage, isFetchingNextPage, onLoadMore, triggerLoadMore])

  useEffect(() => {
    if (allMessages.length === 0) return
    const container = scrollContainerRef.current
    const newestMsg = allMessages.at(-1)
    const newestId = newestMsg?.message_id

    if (!hasScrolledRef.current) {
      if (initialUnreadRef.current > 0 && unreadDividerRef.current && container) {
        const targetTop = Math.max(
          0,
          unreadDividerRef.current.offsetTop - container.clientHeight / 2
        )
        scrollContainerTo(container, targetTop, false)
        setShowScrollBottom(true)
      } else {
        scrollContainerTo(container, container?.scrollHeight ?? 0, false)
      }
      hasScrolledRef.current = true
    } else if (allMessages.length > prevLengthRef.current) {
      const wasPrepended =
        prevLastIdRef.current != null && newestId === prevLastIdRef.current && prevScrollHeightRef.current > 0
      if (wasPrepended && container) {
        const delta = container.scrollHeight - prevScrollHeightRef.current
        if (delta > 0) {
          container.scrollTop += delta
        }
        prevScrollHeightRef.current = 0
      } else {
        const isNearBottom = container
          ? container.scrollHeight - container.scrollTop - container.clientHeight < 200
          : true
        const newestSenderId = newestMsg?.sender_id != null ? Number(newestMsg.sender_id) : undefined
        const isNewestMine =
          currentUserId != null && Number.isFinite(currentUserId) && newestSenderId === currentUserId
        if (isNearBottom || isNewestMine) {
          scrollContainerTo(container, container?.scrollHeight ?? 0, true)
        } else {
          setShowScrollBottom(true)
        }
      }
    }

    prevLengthRef.current = allMessages.length
    prevLastIdRef.current = newestId
  }, [allMessages, currentUserId])

  const handleScroll = useCallback((e: React.UIEvent<HTMLDivElement>) => {
    const el = e.currentTarget
    const isNearBottom = el.scrollHeight - el.scrollTop - el.clientHeight < 120
    setShowScrollBottom((prev) => (prev === !isNearBottom ? prev : !isNearBottom))
  }, [])

  const scrollToBottom = useCallback(() => {
    const container = scrollContainerRef.current
    scrollContainerTo(container, container?.scrollHeight ?? 0, true)
    setShowScrollBottom(false)
  }, [])

  const handleCopyMessage = useCallback(
    (content: string) => {
      if (!content) return
      if (navigator.clipboard?.writeText) {
        void navigator.clipboard.writeText(content).then(() => {
          toast.success(t('copiedMessage'))
        })
      }
    },
    [t]
  )

  const handleJumpToMessage = useCallback((targetId: number) => {
    const container = scrollContainerRef.current
    if (!container) return
    const targetEl = container.querySelector<HTMLElement>(`[data-message-id="${targetId}"]`)
    if (!targetEl) return
    const targetTop = Math.max(0, targetEl.offsetTop - container.clientHeight / 2)
    scrollContainerTo(container, targetTop, true)
    setHighlightedMessageId(targetId)
    if (highlightTimerRef.current) clearTimeout(highlightTimerRef.current)
    highlightTimerRef.current = setTimeout(() => {
      setHighlightedMessageId(null)
    }, HIGHLIGHT_DURATION_MS)
  }, [])

  const handlePreviewImage = useCallback((url: string) => {
    if (url) setPreviewImageUrl(url)
  }, [])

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
    const convName = activeConv?.display_name ?? 'Chat'
    const convAvatar = normalizeAvatarUrl(activeConv?.display_avatar_url)
    return (
      <Center flex={1} p="lg">
        <Stack align="center" gap="sm" ta="center">
          <Avatar src={convAvatar} alt="" name={convName} size="lg" color="brand" />
          <Stack gap={4}>
            <Text fw={600} size="md">
              {convName}
            </Text>
            <Text size="xs" c="dimmed">
              {t('noMessagesDesc')}
            </Text>
          </Stack>
        </Stack>
      </Center>
    )
  }

  const isGroupChat = activeConv?.type === 'GROUP'
  const dateLabels = { today: t('today'), yesterday: t('yesterday') }

  return (
    <Box className={classes.chatListWrapper}>
      <Box ref={scrollContainerRef} onScroll={handleScroll} className={classes.chatScrollContainer}>
        <Box className={classes.chatScrollInner}>
          <Box ref={topSentinelRef} />
          {hasNextPage ? (
            <Center pb="xs">
              <Button
                variant="subtle"
                color="neutral"
                size="xs"
                onClick={triggerLoadMore}
                loading={isFetchingNextPage}
              >
                {t('loadOlder')}
              </Button>
            </Center>
          ) : null}
          {isError ? (
            <Alert color="warning" variant="light" icon={<IconAlertCircle size={16} />} py="xs" mb="xs">
              {t('offlineCachedNote')}
            </Alert>
          ) : null}

          {allMessages.map((msg, idx) => {
            const prev = idx > 0 ? allMessages[idx - 1] : undefined
            const next = idx < allMessages.length - 1 ? allMessages[idx + 1] : undefined
            const msgSenderId = msg.sender_id != null ? Number(msg.sender_id) : undefined
            const isMe =
              currentUserId != null && Number.isFinite(currentUserId) && msgSenderId === currentUserId
            const showDateDivider = idx === 0 || !isSameLocalDay(prev?.created_at, msg.created_at)
            const dateLabel = showDateDivider ? formatDateDividerLabel(msg.created_at, dateLabels) : null
            const groupedWithPrev = !showDateDivider && idx !== unreadIndex && shouldGroupMessages(prev, msg)
            const nextShowsUnread = idx + 1 === unreadIndex
            const groupedWithNext = !nextShowsUnread && Boolean(next && shouldGroupMessages(msg, next))
            const groupPos = getBubbleGroupPosition(groupedWithPrev, groupedWithNext)

            return (
              <MessageItemRow
                key={msg.message_id}
                msg={msg}
                isMe={isMe}
                isGroupChat={isGroupChat}
                groupedWithPrev={groupedWithPrev}
                groupedWithNext={groupedWithNext}
                groupPos={groupPos}
                dateLabel={dateLabel}
                showUnreadDivider={idx === unreadIndex}
                isHighlighted={highlightedMessageId === msg.message_id}
                unreadDividerRef={unreadDividerRef}
                onReply={onReply}
                onRecall={onRecall}
                onCopy={handleCopyMessage}
                onJumpToMessage={handleJumpToMessage}
                onPreviewImage={handlePreviewImage}
              />
            )
          })}

          {typingNames ? (
            <Box className={classes.chatTypingRow} aria-live="polite">
              <Box className={classes.chatTypingBubble} aria-hidden="true">
                <Box className={classes.chatTypingDot} />
                <Box className={classes.chatTypingDot} />
                <Box className={classes.chatTypingDot} />
              </Box>
              <Text size="xs" c="dimmed">
                {t('typing', { name: typingNames })}
              </Text>
            </Box>
          ) : null}

          <Box ref={messagesEndRef} />
        </Box>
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

      <Modal
        opened={Boolean(previewImageUrl)}
        onClose={() => setPreviewImageUrl(null)}
        title={t('viewImage')}
        size="xl"
        centered
      >
        {previewImageUrl ? (
          <Stack gap="md">
            <Image
              src={previewImageUrl}
              alt={t('imageAttachment')}
              className={classes.chatLightboxImage}
            />
            <Group justify="flex-end">
              <Button
                component="a"
                href={previewImageUrl}
                download
                target="_blank"
                rel="noopener noreferrer"
                variant="light"
                color="brand"
                size="sm"
                leftSection={<IconDownload size={16} />}
              >
                {t('downloadImage')}
              </Button>
            </Group>
          </Stack>
        ) : null}
      </Modal>
    </Box>
  )
})
