import { lazy, Suspense, useState, useRef, useMemo, useCallback } from 'react'
import { useTranslation } from 'react-i18next'
import { Box, Button, Center, Drawer, Group, Modal, Stack, Text, ThemeIcon, Title } from '@mantine/core'
import { useMediaQuery } from '@mantine/hooks'
import { IconAlertCircle, IconEdit, IconMessageCircle } from '@tabler/icons-react'
import {
  useConversationMessagesInfiniteQuery,
  useConversationsPresenceQuery,
  useConversationTyping,
  useRecallMessageMutation,
  useSendMessageMutation,
  useAutoMarkAsRead,
  resolveCurrentUserId,
} from '@/queries/useChatQuery'
import { useConversationSummary, useDirectConversationIds } from '@/queries/useMessengerQuery'
import { type WsConnectionStatus } from '@/services/websocket.service'
import { useAuthStore } from '@/stores/authStore'
import { toast } from '@/lib/toast'
import { getApiError } from '@/lib/api-error'
import type { MessageDto } from '@/types'
import { ChatMessageList, type ChatMessageListHandle } from './ChatMessageList'
import { ChatConversationHeader } from './ChatConversationHeader'
import { ChatComposer } from './ChatComposer'
import classes from './chat.module.css'

const LazyChatPortalActions = lazy(() =>
  import('@/components/portal/ChatPortalActions').then((m) => ({ default: m.ChatPortalActions }))
)

interface ChatConversationViewProps {
  conversationId?: number
  onBackToList?: () => void
  onOpenNewChat: () => void
  connectionStatus: WsConnectionStatus
  typingUsers?: Record<number, string>
  onSendTyping?: (isTyping: boolean) => void
}

export function ChatConversationView({
  conversationId,
  onBackToList,
  onOpenNewChat,
  connectionStatus,
  typingUsers,
  onSendTyping,
}: Readonly<ChatConversationViewProps>) {
  const { t } = useTranslation('chat')
  const { t: tp } = useTranslation('portal')
  const isWideDesktop = useMediaQuery('(min-width: 75em)')
  const currentUserId = useAuthStore((state) => resolveCurrentUserId(state.user))
  const [replyTo, setReplyTo] = useState<MessageDto | null>(null)
  const [recallTarget, setRecallTarget] = useState<MessageDto | null>(null)
  const [isDetailsOpen, setIsDetailsOpen] = useState(false)
  const [isPreviewOpen, setIsPreviewOpen] = useState(false)
  const detailsTrigger = useRef<HTMLButtonElement>(null)
  const focusDetails = useCallback((panel: HTMLElement | null) => panel?.focus(), [])
  const closeDetails = useCallback(() => {
    setIsDetailsOpen(false)
    requestAnimationFrame(() => detailsTrigger.current?.focus())
  }, [])

  const messagesEndRef = useRef<HTMLDivElement>(null)
  const messageListActionsRef = useRef<ChatMessageListHandle | null>(null)

  const { data: activeConv } = useConversationSummary(conversationId)

  const isDirectConversation = activeConv?.type === 'DIRECT' && conversationId != null
  const { data: allDirectIds = [] } = useDirectConversationIds(isDirectConversation)
  const presenceIds = useMemo(() => {
    if (!isDirectConversation || conversationId == null) return []
    return allDirectIds.includes(conversationId) ? allDirectIds : [conversationId]
  }, [isDirectConversation, conversationId, allDirectIds])
  const presenceQuery = useConversationsPresenceQuery(presenceIds, isDirectConversation)
  const isOnline = useMemo(
    () => Boolean(presenceQuery.data?.find((p) => p.conversation_id === conversationId)?.active),
    [presenceQuery.data, conversationId]
  )

  const selfTyping = useConversationTyping(conversationId, typingUsers === undefined)
  const effectiveTypingUsers = typingUsers ?? selfTyping.typingUsers
  const effectiveSendTyping = onSendTyping ?? selfTyping.sendTypingStatus

  const messagesQuery = useConversationMessagesInfiniteQuery(conversationId ?? 0)
  const recallMutation = useRecallMessageMutation()
  const sendMessageMutation = useSendMessageMutation()

  useAutoMarkAsRead(
    conversationId,
    activeConv?.unread_count,
    activeConv?.last_message?.message_id,
    connectionStatus === 'CONNECTED'
  )

  const allMessages = useMemo(() => {
    if (!messagesQuery.data?.pages) return []
    const list: MessageDto[] = []
    messagesQuery.data.pages.forEach((page) => {
      if (page.messages) list.push(...page.messages)
    })
    return list.slice().reverse()
  }, [messagesQuery.data?.pages])

  const { refetch, fetchNextPage } = messagesQuery
  const handleRetry = useCallback(() => {
    void refetch()
  }, [refetch])
  const handleLoadMore = useCallback(() => {
    void fetchNextPage()
  }, [fetchNextPage])
  const handleJumpToMessage = useCallback(
    (messageId: number) => {
      if (!isWideDesktop) closeDetails()
      messageListActionsRef.current?.jumpToMessage(messageId)
    },
    [isWideDesktop, closeDetails]
  )
  const handlePreviewImages = useCallback((urls: string[], index: number) => {
    messageListActionsRef.current?.previewImages(urls, index)
  }, [])
  const handleClearReply = useCallback(() => setReplyTo(null), [])

  const { mutateAsync: sendMutateAsync } = sendMessageMutation
  const handleSend = useCallback(
    async (content: string, type: 'TEXT' | 'IMAGE', urls?: string[]): Promise<boolean> => {
      if (!conversationId) return false
      const prevReply = replyTo
      setReplyTo(null)
      try {
        await sendMutateAsync({
          conversationId,
          content,
          messageType: type,
          mediaUrls: urls,
          replyTo: prevReply,
        })
        return true
      } catch (err) {
        setReplyTo(prevReply)
        toast.error(
          err instanceof Error && err.message === 'WS_DISCONNECTED'
            ? t('sendErrorDisconnected')
            : getApiError(err, t('sendErrorDisconnected'))
        )
        return false
      }
    },
    [conversationId, replyTo, sendMutateAsync, t]
  )

  async function handleConfirmRecall() {
    if (!recallTarget?.message_id) return
    try {
      await recallMutation.mutateAsync({
        messageId: recallTarget.message_id,
        mode: 'EVERYONE',
        conversationId,
      })
      toast.success(t('recallSuccess'))
    } catch (err) {
      toast.error(getApiError(err))
    } finally {
      setRecallTarget(null)
    }
  }

  if (!conversationId) {
    return (
      <Box component="section" className={classes.chatConversationPane}>
        <Center flex={1} p="lg">
          <Stack align="center" gap="sm" ta="center" maw={360}>
            <ThemeIcon size="xl" variant="light" color="brand">
              <IconMessageCircle size={28} />
            </ThemeIcon>
            <Title order={2} size="h4">
              {t('noConversationSelected')}
            </Title>
            <Text size="sm" c="dimmed">
              {t('noConversationSelectedDesc')}
            </Text>
            <Button
              color="brand"
              size="sm"
              leftSection={<IconEdit size={16} />}
              onClick={onOpenNewChat}
            >
              {t('newMessage')}
            </Button>
          </Stack>
        </Center>
      </Box>
    )
  }

  const typingNames = Object.values(effectiveTypingUsers).join(', ')
  const detailsContent = (
    <Suspense fallback={null}>
      <LazyChatPortalActions
        conversationId={conversationId}
        conversation={activeConv}
        onClose={closeDetails}
        messages={allMessages}
        hasNextPage={Boolean(messagesQuery.hasNextPage)}
        isFetchingNextPage={messagesQuery.isFetchingNextPage}
        onLoadMore={handleLoadMore}
        onJumpToMessage={handleJumpToMessage}
        onPreviewImages={handlePreviewImages}
      />
    </Suspense>
  )

  return (
    <>
      <Box component="section" className={classes.chatConversationPane}>
        <ChatConversationHeader
          conversation={activeConv}
          status={connectionStatus}
          isOnline={isOnline}
          onBack={onBackToList}
          detailsOpen={isDetailsOpen}
          onToggleDetails={(event) => {
            detailsTrigger.current = event.currentTarget
            if (isDetailsOpen) closeDetails()
            else setIsDetailsOpen(true)
          }}
        />

        <ChatMessageList
          allMessages={allMessages}
          currentUserId={currentUserId}
          isLoading={messagesQuery.isLoading}
          isError={messagesQuery.isError}
          activeConv={activeConv}
          typingNames={typingNames}
          messagesEndRef={messagesEndRef}
          actionsRef={messageListActionsRef}
          onPreviewOpenChange={setIsPreviewOpen}
          onReply={setReplyTo}
          onRecall={setRecallTarget}
          onRetry={handleRetry}
          hasNextPage={messagesQuery.hasNextPage}
          isFetchingNextPage={messagesQuery.isFetchingNextPage}
          onLoadMore={handleLoadMore}
          unreadCount={activeConv?.unread_count}
        />

        <ChatComposer
          replyTo={replyTo}
          onClearReply={handleClearReply}
          onSend={handleSend}
          onSendTyping={effectiveSendTyping}
        />

        <Modal
          opened={Boolean(recallTarget)}
          onClose={() => setRecallTarget(null)}
          title={t('recallConfirmTitle')}
          size="sm"
          centered
        >
          <Stack gap="md">
            <Group gap="sm" wrap="nowrap" align="flex-start">
              <ThemeIcon color="danger" variant="light" size="lg">
                <IconAlertCircle size={20} />
              </ThemeIcon>
              <Text size="sm" c="dimmed">
                {t('recallConfirmDesc')}
              </Text>
            </Group>
            <Group justify="flex-end" gap="xs">
              <Button variant="default" onClick={() => setRecallTarget(null)}>
                {t('cancel')}
              </Button>
              <Button
                color="danger"
                loading={recallMutation.isPending}
                onClick={() => {
                  void handleConfirmRecall()
                }}
              >
                {t('confirmDelete')}
              </Button>
            </Group>
          </Stack>
        </Modal>
      </Box>

      {isDetailsOpen && isWideDesktop ? (
        <Box
          component="aside"
          ref={focusDetails}
          tabIndex={-1}
          id="conversation-details"
          aria-label={tp('messages.details')}
          className={classes.chatDetailsAside}
        >
          {detailsContent}
        </Box>
      ) : null}

      {!isWideDesktop ? (
        <Drawer
          opened={isDetailsOpen}
          onClose={closeDetails}
          closeOnEscape={!isPreviewOpen}
          position="right"
          size="sm"
          padding={0}
          withCloseButton={false}
          aria-label={tp('messages.details')}
        >
          <Box id="conversation-details" h="100%">
            {isDetailsOpen ? detailsContent : null}
          </Box>
        </Drawer>
      ) : null}
    </>
  )
}
