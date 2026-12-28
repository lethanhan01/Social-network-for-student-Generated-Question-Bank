import {
  memo,
  useCallback,
  useEffect,
  useImperativeHandle,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
  type RefObject,
} from 'react'
import { observeElementRect, useVirtualizer } from '@tanstack/react-virtual'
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
  SimpleGrid,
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
  IconChevronLeft,
  IconChevronRight,
  IconCopy,
  IconDownload,
  IconTrash,
} from '@tabler/icons-react'
import { formatDateTime, toDateInput, todayInput } from '@/utils/date'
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
const ONE_DAY_MS = 24 * 60 * 60 * 1000
const VIRTUALIZE_THRESHOLD = 30
const VIRTUAL_INITIAL_RECT = { width: 600, height: 600 }

interface VirtualMessageSlotProps {
  index: number
  start: number
  measureElement: (node: HTMLElement | null) => void
  children: ReactNode
}

const VirtualMessageSlot = memo(function VirtualMessageSlot({
  index,
  start,
  measureElement,
  children,
}: Readonly<VirtualMessageSlotProps>) {
  const nodeRef = useRef<HTMLDivElement | null>(null)

  const setRef = useCallback(
    (node: HTMLDivElement | null) => {
      nodeRef.current = node
      if (node) {
        node.style.transform = `translateY(${start}px)`
      }
      measureElement(node)
    },
    [measureElement, start]
  )

  useLayoutEffect(() => {
    if (nodeRef.current) {
      nodeRef.current.style.transform = `translateY(${start}px)`
    }
  }, [start])

  return (
    <Box ref={setRef} data-index={index} className={classes.chatVirtualItem}>
      {children}
    </Box>
  )
})

interface PreviewMediaState {
  urls: string[]
  index: number
}

interface ImagePreviewModalProps {
  previewMedia: PreviewMediaState | null
  onChangeIndex: (nextIndex: number) => void
  onClose: () => void
}

const ImagePreviewModal = memo(function ImagePreviewModal({
  previewMedia,
  onChangeIndex,
  onClose,
}: Readonly<ImagePreviewModalProps>) {
  const { t } = useTranslation('chat')
  const currentUrl = previewMedia?.urls[previewMedia.index] ?? null
  const total = previewMedia?.urls.length ?? 0
  const isGallery = total > 1

  return (
    <Modal
      opened={Boolean(currentUrl)}
      onClose={onClose}
      title={t('viewImage')}
      size="xl"
      centered
      zIndex={250}
    >
      {currentUrl && previewMedia ? (
        <Stack gap="md">
          <Image
            src={currentUrl}
            alt={t('imageAttachment')}
            className={classes.chatLightboxImage}
          />
          <Group justify={isGallery ? 'space-between' : 'flex-end'} wrap="wrap" gap="xs">
            {isGallery ? (
              <Group component="nav" aria-label={t('viewImage')} gap="xs">
                <Button
                  variant="subtle"
                  color="neutral"
                  size="sm"
                  leftSection={<IconChevronLeft size={16} />}
                  disabled={previewMedia.index <= 0}
                  onClick={() => onChangeIndex(previewMedia.index - 1)}
                >
                  {t('previousImage')}
                </Button>
                <Text component="output" size="sm" c="dimmed">
                  {t('imageCounter', { current: previewMedia.index + 1, total })}
                </Text>
                <Button
                  variant="subtle"
                  color="neutral"
                  size="sm"
                  rightSection={<IconChevronRight size={16} />}
                  disabled={previewMedia.index >= total - 1}
                  onClick={() => onChangeIndex(previewMedia.index + 1)}
                >
                  {t('nextImage')}
                </Button>
              </Group>
            ) : null}
            <Button
              component="a"
              href={currentUrl}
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
  )
})

function scrollContainerTo(container: HTMLElement | null, top: number, smooth: boolean) {
  if (!container) return
  if (typeof container.scrollTo === 'function') {
    container.scrollTo({ top, behavior: smooth ? 'smooth' : 'auto' })
  } else {
    container.scrollTop = top
  }
}

function isCurrentUserSender(senderId: unknown, currentUserId?: number): boolean {
  if (currentUserId == null || !Number.isFinite(currentUserId) || senderId == null) {
    return false
  }
  return Number(senderId) === currentUserId
}

function isDefaultImageCaptionText(
  trimmedContent: string,
  hasMedia: boolean,
  sentImageLabel: string,
  imageAttachmentLabel: string
): boolean {
  if (!hasMedia) return false
  return trimmedContent === sentImageLabel || trimmedContent === imageAttachmentLabel
}

function applyNewMessagesScroll(
  container: HTMLElement | null,
  prevScrollHeight: number,
  wasPrepended: boolean,
  isNewestMine: boolean
): { resetPrevHeight: boolean; showScrollBottom: boolean } {
  if (wasPrepended && container) {
    const delta = container.scrollHeight - prevScrollHeight
    if (delta > 0) {
      container.scrollTop += delta
    }
    return { resetPrevHeight: true, showScrollBottom: false }
  }
  const isNearBottom = container
    ? container.scrollHeight - container.scrollTop - container.clientHeight < 200
    : true
  if (isNearBottom || isNewestMine) {
    scrollContainerTo(container, container?.scrollHeight ?? 0, true)
    return { resetPrevHeight: false, showScrollBottom: false }
  }
  return { resetPrevHeight: false, showScrollBottom: true }
}

export interface ChatMessageListHandle {
  jumpToMessage: (messageId: number) => void
  previewImages: (urls: string[], index: number) => void
}

interface ChatMessageListProps {
  allMessages: MessageDto[]
  currentUserId?: number
  isLoading: boolean
  isError: boolean
  activeConv?: ConversationDto
  typingNames?: string
  messagesEndRef: RefObject<HTMLDivElement | null>
  actionsRef?: RefObject<ChatMessageListHandle | null>
  onPreviewOpenChange?: (open: boolean) => void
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
  onPreviewImage: (urls: string[], index: number) => void
}

interface MessageHoverActionsProps {
  msg: MessageDto
  canCopy: boolean
  canRecall: boolean
  onReply: (msg: MessageDto) => void
  onRecall: (msg: MessageDto) => void
  onCopy: (content: string) => void
}

function MessageHoverActions({
  msg,
  canCopy,
  canRecall,
  onReply,
  onRecall,
  onCopy,
}: Readonly<MessageHoverActionsProps>) {
  const { t } = useTranslation('chat')
  return (
    <Box className={classes.chatMessageActions}>
      <Tooltip label={t('reply')} openDelay={300}>
        <ActionIcon
          variant="subtle"
          color="neutral"
          size="sm"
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
            onClick={() => onRecall(msg)}
            aria-label={t('recallMessage')}
          >
            <IconTrash size={14} />
          </ActionIcon>
        </Tooltip>
      ) : null}
    </Box>
  )
}

interface MessageBubbleContentProps {
  msg: MessageDto
  isMe: boolean
  groupPos: BubbleGroupPosition
  isRevoked: boolean
  isEmojiOnly: boolean
  isOptimistic: boolean
  showTextContent: boolean
  onJumpToMessage: (messageId: number) => void
  onPreviewImage: (urls: string[], index: number) => void
}

function MessageBubbleContent({
  msg,
  isMe,
  groupPos,
  isRevoked,
  isEmojiOnly,
  isOptimistic,
  showTextContent,
  onJumpToMessage,
  onPreviewImage,
}: Readonly<MessageBubbleContentProps>) {
  const { t } = useTranslation('chat')
  const reply = msg.reply_to_message
  const mediaUrls = (msg.media_urls ?? []).filter((url): url is string => Boolean(url))

  const replyQuoteNode =
    !isRevoked && reply ? (
      <UnstyledButton
        className={classes.chatReplyQuoteBtn}
        onClick={() => {
          if (reply.message_id) onJumpToMessage(reply.message_id)
        }}
      >
        {reply.sender_name ? (
          <Text size="xs" fw={600} c="inherit" truncate="end">
            {reply.sender_name}
          </Text>
        ) : null}
        <Text size="xs" c="inherit" truncate="end">
          {reply.content_preview || t('recalledNote')}
        </Text>
      </UnstyledButton>
    ) : null

  const textNode = showTextContent ? (
    <Text size={isEmojiOnly ? undefined : 'sm'} c="inherit">
      {msg.content}
      {msg.edited ? (
        <Text component="span" size="xs" c="inherit" fs="italic" ml={6}>
          ({t('edited')})
        </Text>
      ) : null}
    </Text>
  ) : null

  if (!isRevoked && mediaUrls.length > 0) {
    return (
      <Box
        className={classes.chatMediaStack}
        mod={{
          mine: isMe,
          optimistic: isOptimistic,
        }}
      >
        {replyQuoteNode}
        {mediaUrls.length === 1 ? (
          <UnstyledButton
            className={classes.chatMediaTrigger}
            onClick={() => onPreviewImage(mediaUrls, 0)}
            aria-label={t('viewImage')}
          >
            <Image
              src={mediaUrls[0]}
              alt={t('imageAttachment')}
              loading="lazy"
              decoding="async"
              className={classes.chatMediaImage}
            />
          </UnstyledButton>
        ) : (
          <SimpleGrid cols={2} spacing="xs" className={classes.chatMediaGrid}>
            {mediaUrls.map((url, index) => (
              <UnstyledButton
                key={`${url}-${index}`}
                className={classes.chatMediaGridCell}
                onClick={() => onPreviewImage(mediaUrls, index)}
                aria-label={t('viewImageAt', { current: index + 1, total: mediaUrls.length })}
              >
                <Image
                  src={url}
                  alt={t('imageAttachment')}
                  loading="lazy"
                  decoding="async"
                  className={classes.chatMediaGridImage}
                />
              </UnstyledButton>
            ))}
          </SimpleGrid>
        )}
        {textNode ? (
          <Box
            className={classes.chatBubble}
            mod={{
              mine: isMe,
              'group-pos': groupPos,
            }}
          >
            {textNode}
          </Box>
        ) : null}
      </Box>
    )
  }

  return (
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
      {replyQuoteNode}

      {isRevoked ? (
        <Text size="sm" fs="italic" c="inherit">
          {t('recalledNote')}
        </Text>
      ) : (
        textNode
      )}
    </Box>
  )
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
  const hasMedia = Boolean(msg.media_urls?.some(Boolean))
  const hasReply = Boolean(msg.reply_to_message)
  const isRevoked = Boolean(msg.revoked)
  const isOptimistic = msg.message_id != null && msg.message_id < 0
  const trimmedContent = msg.content?.trim() ?? ''
  const isDefaultImageCaption = isDefaultImageCaptionText(
    trimmedContent,
    hasMedia,
    t('sentImage'),
    t('imageAttachment')
  )
  const showTextContent = Boolean(msg.content) && !isDefaultImageCaption
  const isEmojiOnly = !isRevoked && isEmojiOnlyMessage(msg.content, hasMedia, hasReply)
  const showSenderName = isGroupChat && !isMe && !groupedWithPrev && Boolean(msg.sender_name)
  const showAvatar = !isMe && !groupedWithNext
  const avatarSrc = normalizeAvatarUrl(msg.avatar_url)
  const canCopy = !isRevoked && showTextContent && Boolean(trimmedContent)
  const canRecall = isMe && !isRevoked && Boolean(msg.message_id && msg.message_id > 0)
  const timestampTooltip = msg.created_at ? formatDateTime(msg.created_at) : ''

  const actionsNode = isRevoked ? null : (
    <MessageHoverActions
      msg={msg}
      canCopy={canCopy}
      canRecall={canRecall}
      onReply={onReply}
      onRecall={onRecall}
      onCopy={onCopy}
    />
  )

  const bubbleContent = (
    <MessageBubbleContent
      msg={msg}
      isMe={isMe}
      groupPos={groupPos}
      isRevoked={isRevoked}
      isEmojiOnly={isEmojiOnly}
      isOptimistic={isOptimistic}
      showTextContent={showTextContent}
      onJumpToMessage={onJumpToMessage}
      onPreviewImage={onPreviewImage}
    />
  )

  return (
    <Box
      className={classes.chatMessageItem}
      mod={{ grouped: groupedWithPrev && !dateLabel && !showUnreadDivider }}
    >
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
            <Box title={timestampTooltip} miw={0}>
              {bubbleContent}
            </Box>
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
  actionsRef,
  onPreviewOpenChange,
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
  const [previewMedia, setPreviewMedia] = useState<PreviewMediaState | null>(null)
  const highlightTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const scrollRafRef = useRef<number | null>(null)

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

  const todayLabel = t('today')
  const yesterdayLabel = t('yesterday')
  const { rowMeta, messageIndexById } = useMemo(() => {
    const refDays = {
      today: todayInput(),
      yesterday: toDateInput(new Date(Date.now() - ONE_DAY_MS)),
    }
    const labels = { today: todayLabel, yesterday: yesterdayLabel }
    const indexMap = new Map<number, number>()
    const meta = allMessages.map((msg, idx) => {
      if (msg.message_id != null) indexMap.set(msg.message_id, idx)
      const prev = idx > 0 ? allMessages[idx - 1] : undefined
      const next = idx < allMessages.length - 1 ? allMessages[idx + 1] : undefined
      const msgSenderId = msg.sender_id != null ? Number(msg.sender_id) : undefined
      const isMe =
        currentUserId != null && Number.isFinite(currentUserId) && msgSenderId === currentUserId
      const showDateDivider = idx === 0 || !isSameLocalDay(prev?.created_at, msg.created_at)
      const dateLabel = showDateDivider
        ? formatDateDividerLabel(msg.created_at, labels, refDays)
        : null
      const groupedWithPrev =
        !showDateDivider && idx !== unreadIndex && shouldGroupMessages(prev, msg)
      const nextShowsUnread = idx + 1 === unreadIndex
      const groupedWithNext =
        !nextShowsUnread && Boolean(next && shouldGroupMessages(msg, next))
      const groupPos = getBubbleGroupPosition(groupedWithPrev, groupedWithNext)
      return {
        msg,
        isMe,
        groupedWithPrev,
        groupedWithNext,
        groupPos,
        dateLabel,
        showUnreadDivider: idx === unreadIndex,
      }
    })
    return { rowMeta: meta, messageIndexById: indexMap }
  }, [allMessages, currentUserId, unreadIndex, todayLabel, yesterdayLabel])

  const isVirtualized = rowMeta.length > VIRTUALIZE_THRESHOLD

  const virtualizer = useVirtualizer({
    count: isVirtualized ? rowMeta.length : 0,
    getScrollElement: () => scrollContainerRef.current,
    estimateSize: () => 72,
    overscan: 8,
    getItemKey: (index) => rowMeta[index]?.msg.message_id ?? index,
    initialRect: VIRTUAL_INITIAL_RECT,
    observeElementRect: (instance, cb) =>
      observeElementRect(instance, (rect) => {
        cb(rect.height > 0 ? rect : VIRTUAL_INITIAL_RECT)
      }),
  })

  useEffect(() => {
    return () => {
      if (highlightTimerRef.current) clearTimeout(highlightTimerRef.current)
      if (scrollRafRef.current != null) cancelAnimationFrame(scrollRafRef.current)
    }
  }, [])

  const triggerLoadMore = useCallback(() => {
    const container = scrollContainerRef.current
    if (container) {
      prevScrollHeightRef.current = Math.max(container.scrollHeight, virtualizer.getTotalSize())
    }
    onLoadMore?.()
  }, [onLoadMore, virtualizer])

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
    const totalHeight = Math.max(container?.scrollHeight ?? 0, virtualizer.getTotalSize())

    if (!hasScrolledRef.current) {
      if (unreadIndex >= 0 && initialUnreadRef.current > 0) {
        if (isVirtualized) {
          virtualizer.scrollToIndex(unreadIndex, { align: 'center' })
        } else if (unreadDividerRef.current && container) {
          const targetTop = Math.max(
            0,
            unreadDividerRef.current.offsetTop - container.clientHeight / 2
          )
          scrollContainerTo(container, targetTop, false)
        }
        setShowScrollBottom(true)
      } else {
        scrollContainerTo(container, totalHeight, false)
      }
      hasScrolledRef.current = true
    } else if (allMessages.length > prevLengthRef.current) {
      const wasPrepended =
        prevLastIdRef.current != null &&
        newestId === prevLastIdRef.current &&
        prevScrollHeightRef.current > 0
      if (wasPrepended && container) {
        const delta = totalHeight - prevScrollHeightRef.current
        if (delta > 0) {
          container.scrollTop += delta
        }
        prevScrollHeightRef.current = 0
      } else {
        const { showScrollBottom: nextShowBottom } = applyNewMessagesScroll(
          container,
          prevScrollHeightRef.current,
          false,
          isCurrentUserSender(newestMsg?.sender_id, currentUserId)
        )
        if (nextShowBottom) setShowScrollBottom(true)
      }
    }

    prevLengthRef.current = allMessages.length
    prevLastIdRef.current = newestId
  }, [allMessages, currentUserId, unreadIndex, isVirtualized, virtualizer])

  const handleScroll = useCallback((e: React.UIEvent<HTMLDivElement>) => {
    const el = e.currentTarget
    if (scrollRafRef.current != null) return
    scrollRafRef.current = requestAnimationFrame(() => {
      scrollRafRef.current = null
      const isNearBottom = el.scrollHeight - el.scrollTop - el.clientHeight < 120
      setShowScrollBottom((prev) => (prev === !isNearBottom ? prev : !isNearBottom))
    })
  }, [])

  const scrollToBottom = useCallback(() => {
    const container = scrollContainerRef.current
    const targetTop = Math.max(container?.scrollHeight ?? 0, virtualizer.getTotalSize())
    scrollContainerTo(container, targetTop, true)
    setShowScrollBottom(false)
  }, [virtualizer])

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

  const handleJumpToMessage = useCallback(
    (targetId: number) => {
      const targetIndex = messageIndexById.get(targetId)
      if (targetIndex == null) return
      if (isVirtualized) {
        virtualizer.scrollToIndex(targetIndex, { align: 'center', behavior: 'smooth' })
      } else {
        const container = scrollContainerRef.current
        const targetEl = container?.querySelector<HTMLElement>(`[data-message-id="${targetId}"]`)
        if (container && targetEl) {
          const targetTop = Math.max(0, targetEl.offsetTop - container.clientHeight / 2)
          scrollContainerTo(container, targetTop, true)
        }
      }
      setHighlightedMessageId(targetId)
      if (highlightTimerRef.current) clearTimeout(highlightTimerRef.current)
      highlightTimerRef.current = setTimeout(() => {
        setHighlightedMessageId(null)
      }, HIGHLIGHT_DURATION_MS)
    },
    [isVirtualized, messageIndexById, virtualizer]
  )

  const handlePreviewImage = useCallback(
    (urls: string[], index: number) => {
      if (urls.length > 0) {
        setPreviewMedia({ urls, index })
        onPreviewOpenChange?.(true)
      }
    },
    [onPreviewOpenChange]
  )

  useImperativeHandle(
    actionsRef,
    () => ({
      jumpToMessage: handleJumpToMessage,
      previewImages: handlePreviewImage,
    }),
    [handleJumpToMessage, handlePreviewImage]
  )

  const handleChangePreviewIndex = useCallback((nextIndex: number) => {
    setPreviewMedia((prev) =>
      prev && nextIndex >= 0 && nextIndex < prev.urls.length ? { ...prev, index: nextIndex } : prev
    )
  }, [])

  const handleClosePreview = useCallback(() => {
    setPreviewMedia(null)
    onPreviewOpenChange?.(false)
  }, [onPreviewOpenChange])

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
          <ThemeIcon color="danger" variant="light" size="xl">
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
  const virtualItems = virtualizer.getVirtualItems()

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
            <Alert
              color="warning"
              variant="light"
              icon={<IconAlertCircle size={16} />}
              py="xs"
              mb="xs"
            >
              {t('offlineCachedNote')}
            </Alert>
          ) : null}

          {isVirtualized ? (
            <Box className={classes.chatVirtualStage} h={virtualizer.getTotalSize()}>
              {virtualItems.map((virtualItem) => {
                const row = rowMeta[virtualItem.index]
                if (!row) return null
                return (
                  <VirtualMessageSlot
                    key={virtualItem.key}
                    index={virtualItem.index}
                    start={virtualItem.start}
                    measureElement={virtualizer.measureElement}
                  >
                    <MessageItemRow
                      msg={row.msg}
                      isMe={row.isMe}
                      isGroupChat={isGroupChat}
                      groupedWithPrev={row.groupedWithPrev}
                      groupedWithNext={row.groupedWithNext}
                      groupPos={row.groupPos}
                      dateLabel={row.dateLabel}
                      showUnreadDivider={row.showUnreadDivider}
                      isHighlighted={highlightedMessageId === row.msg.message_id}
                      unreadDividerRef={unreadDividerRef}
                      onReply={onReply}
                      onRecall={onRecall}
                      onCopy={handleCopyMessage}
                      onJumpToMessage={handleJumpToMessage}
                      onPreviewImage={handlePreviewImage}
                    />
                  </VirtualMessageSlot>
                )
              })}
            </Box>
          ) : (
            rowMeta.map((row) => (
              <MessageItemRow
                key={row.msg.message_id}
                msg={row.msg}
                isMe={row.isMe}
                isGroupChat={isGroupChat}
                groupedWithPrev={row.groupedWithPrev}
                groupedWithNext={row.groupedWithNext}
                groupPos={row.groupPos}
                dateLabel={row.dateLabel}
                showUnreadDivider={row.showUnreadDivider}
                isHighlighted={highlightedMessageId === row.msg.message_id}
                unreadDividerRef={unreadDividerRef}
                onReply={onReply}
                onRecall={onRecall}
                onCopy={handleCopyMessage}
                onJumpToMessage={handleJumpToMessage}
                onPreviewImage={handlePreviewImage}
              />
            ))
          )}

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

      <ImagePreviewModal
        previewMedia={previewMedia}
        onChangeIndex={handleChangePreviewIndex}
        onClose={handleClosePreview}
      />
    </Box>
  )
})
