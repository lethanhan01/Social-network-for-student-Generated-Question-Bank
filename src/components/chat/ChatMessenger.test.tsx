import { createRef } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { axe } from 'jest-axe'
import { QueryClient } from '@tanstack/react-query'
import { Box } from '@mantine/core'
import { act, fireEvent, render, screen, waitFor } from '@test-utils'
import { useAuthStore } from '@/stores/authStore'
import { websocketService, type WsConnectionStatus } from '@/services/websocket.service'
import * as mediaUploadService from '@/services/media-upload.service'
import { toast } from '@/lib/toast'
import type { WsMessageBroadcastDto } from '@/types/websocket.types'
import { queryKeys } from '@/lib/query-keys'
import { useChatRealtimeSync, useSendMessageMutation } from '@/queries/useChatQuery'
import { ChatConversationView } from './ChatConversationView'
import { ChatConversationHeader } from './ChatConversationHeader'
import { ChatSidebar } from './ChatSidebar'
import { NewChatModal } from './NewChatModal'
import { ChatMessageList } from './ChatMessageList'
import { ChatComposer } from './ChatComposer'

describe('Messenger Chat Components', () => {
  describe('ChatConversationView (EmptyState)', () => {
    it('renders empty state when no conversation is selected', () => {
      const handleOpenNewChat = vi.fn()
      render(
        <ChatConversationView
          conversationId={undefined}
          onOpenNewChat={handleOpenNewChat}
          connectionStatus="CONNECTED"
          typingUsers={{}}
          onSendTyping={vi.fn()}
        />
      )

      expect(screen.getByText('Chưa chọn đoạn chat nào')).toBeInTheDocument()
      const newChatBtn = screen.getByRole('button', { name: /tạo đoạn chat mới/i })
      expect(newChatBtn).toBeInTheDocument()

      fireEvent.click(newChatBtn)
      expect(handleOpenNewChat).toHaveBeenCalledTimes(1)
    })
  })

  describe('ChatConversationView (Sending & Binding)', () => {
    it('renders message input and allows typing', () => {
      render(
        <ChatConversationView
          conversationId={1}
          onOpenNewChat={vi.fn()}
          connectionStatus="CONNECTED"
          typingUsers={{}}
          onSendTyping={vi.fn()}
        />
      )

      const input = screen.getByPlaceholderText('Nhập tin nhắn…')
      expect(input).toBeInTheDocument()
      fireEvent.change(input, { target: { value: 'Tin nhắn thử nghiệm' } })
      expect(input).toHaveValue('Tin nhắn thử nghiệm')
    })
  })

  describe('ChatMessageList', () => {
    it('renders error state and triggers retry', () => {
      const handleRetry = vi.fn()
      render(
        <ChatMessageList
          allMessages={[]}
          isLoading={false}
          isError={true}
          messagesEndRef={createRef()}
          onReply={vi.fn()}
          onRecall={vi.fn()}
          onRetry={handleRetry}
        />
      )

      expect(screen.getByText('Không thể tải tin nhắn')).toBeInTheDocument()
      const retryBtn = screen.getByRole('button', { name: /thử lại/i })
      fireEvent.click(retryBtn)
      expect(handleRetry).toHaveBeenCalledTimes(1)
    })

    it('renders message bubbles when messages exist', () => {
      const messages = [
        { message_id: 1, sender_id: 99, sender_name: 'Lan', content: 'Xin chào các bạn!' },
        { message_id: 2, sender_id: 1, sender_name: 'An', content: 'Chào Lan!' },
      ]
      render(
        <ChatMessageList
          allMessages={messages}
          currentUserId={1}
          isLoading={false}
          isError={false}
          messagesEndRef={createRef()}
          onReply={vi.fn()}
          onRecall={vi.fn()}
          onRetry={vi.fn()}
        />
      )

      expect(screen.getByText('Xin chào các bạn!')).toBeInTheDocument()
      expect(screen.getByText('Chào Lan!')).toBeInTheDocument()
    })

    it('hides recall button for optimistic message with negative message_id', () => {
      const messages = [
        { message_id: -999, sender_id: 1, sender_name: 'An', content: 'Tin nhắn đang gửi' },
      ]
      render(
        <ChatMessageList
          allMessages={messages}
          currentUserId={1}
          isLoading={false}
          isError={false}
          messagesEndRef={createRef()}
          onReply={vi.fn()}
          onRecall={vi.fn()}
          onRetry={vi.fn()}
        />
      )

      expect(screen.getByText('Tin nhắn đang gửi')).toBeInTheDocument()
      expect(screen.queryByRole('button', { name: /thu hồi/i })).not.toBeInTheDocument()
    })

    it('shows recall button for confirmed message with positive message_id', () => {
      const messages = [
        { message_id: 123, sender_id: 1, sender_name: 'An', content: 'Tin nhắn đã lưu' },
      ]
      render(
        <ChatMessageList
          allMessages={messages}
          currentUserId={1}
          isLoading={false}
          isError={false}
          messagesEndRef={createRef()}
          onReply={vi.fn()}
          onRecall={vi.fn()}
          onRetry={vi.fn()}
        />
      )

      expect(screen.getByText('Tin nhắn đã lưu')).toBeInTheDocument()
      expect(screen.getByRole('button', { name: /thu hồi/i })).toBeInTheDocument()
    })

    it('renders unread messages divider when unreadCount is greater than 0', () => {
      const messages = [
        { message_id: 1, sender_id: 2, sender_name: 'Lan', content: 'Tin cũ' },
        { message_id: 2, sender_id: 2, sender_name: 'Lan', content: 'Tin mới chưa đọc' },
      ]
      render(
        <ChatMessageList
          allMessages={messages}
          currentUserId={1}
          isLoading={false}
          isError={false}
          messagesEndRef={createRef()}
          onReply={vi.fn()}
          onRecall={vi.fn()}
          onRetry={vi.fn()}
          unreadCount={1}
        />
      )

      expect(screen.getByText('Tin nhắn chưa đọc')).toBeInTheDocument()
      expect(screen.getByRole('separator')).toBeInTheDocument()
    })
  })

  describe('ChatSidebar', () => {
    it('renders sidebar title, action buttons, and search input without hidden vault link', () => {
      render(<ChatSidebar onSelectConversation={vi.fn()} onOpenNewChat={vi.fn()} />, {
        initialEntries: ['/messages'],
      })

      expect(screen.getByRole('heading', { level: 1, name: /đoạn chat/i })).toBeInTheDocument()
      expect(
        screen.getByRole('searchbox', { name: /tìm kiếm cuộc trò chuyện/i })
      ).toBeInTheDocument()
      expect(screen.queryByRole('link', { name: /kho hội thoại ẩn/i })).not.toBeInTheDocument()
    })
  })

  describe('NewChatModal', () => {
    it('renders new chat modal with direct and group chat tabs', () => {
      render(<NewChatModal open={true} onClose={vi.fn()} onCreated={vi.fn()} />)

      expect(screen.getByText('Tạo đoạn chat mới')).toBeInTheDocument()
      expect(screen.getByRole('radio', { name: /nhắn tin trực tiếp/i })).toBeInTheDocument()
      expect(screen.getByRole('radio', { name: /tạo nhóm chat/i })).toBeInTheDocument()
    })
  })

  describe('Optimistic Binding & WS Echo Reconciliation', () => {
    afterEach(() => {
      vi.restoreAllMocks()
      vi.useRealTimers()
      useAuthStore.getState().clearAuth()
    })

    function setupRealtimeHarness(initialStatus: WsConnectionStatus = 'CONNECTED') {
      let currentStatus: WsConnectionStatus = initialStatus
      let msgListener: ((msg: WsMessageBroadcastDto) => void) | undefined
      const statusListeners = new Set<(status: WsConnectionStatus) => void>()

      vi.spyOn(websocketService, 'connect').mockImplementation(() => {})
      vi.spyOn(websocketService, 'getStatus').mockImplementation(() => currentStatus)
      vi.spyOn(websocketService, 'onStatusChange').mockImplementation((cb) => {
        statusListeners.add(cb)
        cb(currentStatus)
        return () => statusListeners.delete(cb)
      })
      vi.spyOn(websocketService, 'onMessage').mockImplementation((cb) => {
        msgListener = cb
        return () => {
          if (msgListener === cb) msgListener = undefined
        }
      })
      vi.spyOn(websocketService, 'subscribeTyping').mockImplementation(() => () => {})
      const sendSpy = vi.spyOn(websocketService, 'sendMessage').mockReturnValue(true)

      const queryClient = new QueryClient({
        defaultOptions: {
          queries: { retry: false, gcTime: Infinity },
          mutations: { retry: false },
        },
      })
      useAuthStore
        .getState()
        .setAuth({ user_id: 7, username: 'an.nguyen', fullName: 'An', roles: ['STUDENT'] }, 'tok')

      queryClient.setQueryData(queryKeys.conversations.infiniteMessages(1), {
        pageParams: [undefined],
        pages: [
          {
            conversation_id: 1,
            messages: [{ message_id: 10, sender_id: 99, content: 'hello' }],
            pagination: { has_next: false },
          },
        ],
      })
      queryClient.setQueryData(queryKeys.conversations.infiniteList(), {
        pageParams: [undefined],
        pages: [
          {
            items: [{ conversation_id: 1, display_name: 'Lan', unread_count: 0 }],
            pagination: { has_next: false },
          },
        ],
      })

      let triggerSend!: (content: string) => Promise<unknown>
      function Harness() {
        useChatRealtimeSync(1)
        const sendMutation = useSendMessageMutation()
        const data = queryClient.getQueryData<{
          pages: Array<{
            messages?: Array<{
              message_id?: number
              sender_id?: number
              sender_name?: string
              content?: string
            }>
          }>
        }>(queryKeys.conversations.infiniteMessages(1))
        const allMessages = (data?.pages.flatMap((p) => p.messages ?? []) ?? []).slice().reverse()
        triggerSend = (content: string) => sendMutation.mutateAsync({ conversationId: 1, content })
        return (
          <ChatMessageList
            allMessages={allMessages}
            currentUserId={7}
            isLoading={false}
            isError={false}
            messagesEndRef={createRef()}
            onReply={vi.fn()}
            onRecall={vi.fn()}
            onRetry={vi.fn()}
          />
        )
      }

      const utils = render(<Harness />, { queryClient })

      return {
        ...utils,
        queryClient,
        sendSpy,
        triggerSend: (c: string) => triggerSend(c),
        emitWsMessage: (msg: WsMessageBroadcastDto) => msgListener?.(msg),
        setWsStatus: (next: WsConnectionStatus) => {
          currentStatus = next
          statusListeners.forEach((cb) => cb(next))
        },
      }
    }

    it('binds optimistic message immediately on right and replaces it in-place when WS echo arrives (even without sender_id/sender_name)', async () => {
      const { queryClient, triggerSend, emitWsMessage, rerender } = setupRealtimeHarness('CONNECTED')

      await act(async () => {
        await triggerSend('hiiiiii')
      })

      act(() => {
        emitWsMessage({
          message_id: 505,
          conversation_id: 1,
          sender_id: undefined,
          sender_name: undefined,
          content: 'hiiiiii',
          message_type: 'TEXT',
          created_at: '2026-11-13T07:00:00Z',
        })
      })

      const cache = queryClient.getQueryData<{
        pages: Array<{
          messages?: Array<{ message_id?: number; sender_id?: number; content?: string }>
        }>
      }>(queryKeys.conversations.infiniteMessages(1))
      const messages = cache?.pages[0]?.messages ?? []
      expect(messages.filter((m) => m.content === 'hiiiiii')).toHaveLength(1)
      expect(messages[0]?.message_id).toBe(505)
      expect(messages[0]?.sender_id).toBe(7)

      const listCache = queryClient.getQueryData<{
        pages: Array<{
          items?: Array<{ last_message?: { message_id?: number; content?: string } }>
        }>
      }>(queryKeys.conversations.infiniteList())
      expect(listCache?.pages[0]?.items?.[0]?.last_message?.message_id).toBe(505)
      expect(listCache?.pages[0]?.items?.[0]?.last_message?.content).toBe('hiiiiii')

      rerender(<Box />)
    })

    it('binds immediately when CONNECTING, waits for CONNECTED, and rolls back exact message on timeout', async () => {
      vi.useFakeTimers()
      const { queryClient, triggerSend, sendSpy } = setupRealtimeHarness('CONNECTING')

      let rejected = false
      const promise = triggerSend('tin đang kết nối').catch(() => {
        rejected = true
      })

      // Flush microtask so TanStack Query enters mutationFn and binds optimistically before WS finishes connecting
      await act(async () => {
        await Promise.resolve()
      })

      const midCache = queryClient.getQueryData<{
        pages: Array<{ messages?: Array<{ content?: string }> }>
      }>(queryKeys.conversations.infiniteMessages(1))
      expect(midCache?.pages[0]?.messages?.some((m) => m.content === 'tin đang kết nối')).toBe(true)
      expect(sendSpy).not.toHaveBeenCalled()

      await act(async () => {
        await vi.advanceTimersByTimeAsync(2100)
        await promise
      })

      expect(rejected).toBe(true)
      const afterCache = queryClient.getQueryData<{
        pages: Array<{ messages?: Array<{ content?: string }> }>
      }>(queryKeys.conversations.infiniteMessages(1))
      expect(afterCache?.pages[0]?.messages?.some((m) => m.content === 'tin đang kết nối')).toBe(
        false
      )
    })

    it('fails fast when DISCONNECTED without inserting optimistic message', async () => {
      const { queryClient, triggerSend, sendSpy } = setupRealtimeHarness('DISCONNECTED')
      await expect(triggerSend('offline msg')).rejects.toThrow('WS_DISCONNECTED')
      expect(sendSpy).not.toHaveBeenCalled()
      const cache = queryClient.getQueryData<{
        pages: Array<{ messages?: Array<{ content?: string }> }>
      }>(queryKeys.conversations.infiniteMessages(1))
      expect(cache?.pages[0]?.messages?.some((m) => m.content === 'offline msg')).toBe(false)
    })

    it('aligns own messages on the right even when sender_id arrives as numeric string and auto-scrolls internally', async () => {
      const scrollToSpy = vi.fn()
      const origScrollTo = HTMLElement.prototype.scrollTo
      HTMLElement.prototype.scrollTo = scrollToSpy
      try {
        const endRef = createRef<HTMLDivElement>()
        const { rerender } = render(
          <ChatMessageList
            allMessages={[
              {
                message_id: 1,
                sender_id: '7' as unknown as number,
                sender_name: 'An',
                content: 'Tin của mình',
              },
            ]}
            currentUserId={7}
            isLoading={false}
            isError={false}
            messagesEndRef={endRef}
            onReply={vi.fn()}
            onRecall={vi.fn()}
            onRetry={vi.fn()}
          />
        )

        const bubbleText = screen.getByText('Tin của mình')
        const row = bubbleText.closest('[data-mine]')
        expect(row).not.toBeNull()

        scrollToSpy.mockClear()
        rerender(
          <ChatMessageList
            allMessages={[
              { message_id: 1, sender_id: 7, sender_name: 'An', content: 'Tin của mình' },
              { message_id: 2, sender_id: 7, sender_name: 'An', content: 'Tin mới gửi' },
            ]}
            currentUserId={7}
            isLoading={false}
            isError={false}
            messagesEndRef={endRef}
            onReply={vi.fn()}
            onRecall={vi.fn()}
            onRetry={vi.fn()}
          />
        )
        await waitFor(() => expect(scrollToSpy).toHaveBeenCalled())
      } finally {
        HTMLElement.prototype.scrollTo = origScrollTo
      }
    })
  })

  describe('Performance Guards (Typing Throttle & Timer Cleanup)', () => {
    afterEach(() => {
      vi.useRealTimers()
      vi.restoreAllMocks()
    })

    it('throttles typing frames in ChatComposer and stops typing after idle or clear', () => {
      vi.useFakeTimers()
      const onSendTyping = vi.fn()
      render(
        <ChatComposer
          replyTo={null}
          onClearReply={vi.fn()}
          onSend={vi.fn().mockResolvedValue(true)}
          onSendTyping={onSendTyping}
        />
      )
      const input = screen.getByPlaceholderText('Nhập tin nhắn…')
      fireEvent.change(input, { target: { value: 'h' } })
      fireEvent.change(input, { target: { value: 'he' } })
      fireEvent.change(input, { target: { value: 'hel' } })
      fireEvent.change(input, { target: { value: 'hell' } })
      fireEvent.change(input, { target: { value: 'hello' } })

      // 5 rapid keystrokes emit only 1 throttled typing=true event
      expect(onSendTyping).toHaveBeenCalledTimes(1)
      expect(onSendTyping).toHaveBeenLastCalledWith(true)

      // Idle timeout stops typing automatically
      act(() => {
        vi.advanceTimersByTime(2600)
      })
      expect(onSendTyping).toHaveBeenLastCalledWith(false)
    })

    it('cleans up pending subscribeTyping timers on unmount without firing stale callbacks', () => {
      vi.useFakeTimers()
      let emitTyping:
        | ((payload: {
            conversation_id: number
            user_id: number
            username: string
            is_typing: boolean
          }) => void)
        | undefined
      vi.spyOn(websocketService, 'connect').mockImplementation(() => {})
      vi.spyOn(websocketService, 'onStatusChange').mockImplementation((cb) => {
        cb('CONNECTED')
        return () => {}
      })
      vi.spyOn(websocketService, 'onMessage').mockImplementation(() => () => {})
      vi.spyOn(websocketService, 'subscribeTyping').mockImplementation((_convId, cb) => {
        emitTyping = cb
        return () => {}
      })

      const queryClient = new QueryClient({
        defaultOptions: { queries: { retry: false, gcTime: Infinity } },
      })
      function TypingHarness() {
        useChatRealtimeSync(42)
        return null
      }

      const { unmount } = render(<TypingHarness />, { queryClient })
      const baselineTimers = vi.getTimerCount()
      act(() => {
        emitTyping?.({ conversation_id: 42, user_id: 9, username: 'Lan', is_typing: true })
      })
      expect(vi.getTimerCount()).toBe(baselineTimers + 1)

      unmount()
      expect(vi.getTimerCount()).toBeLessThanOrEqual(baselineTimers)
    })
  })

  describe('UI/UX Enhancements & Accessibility', () => {
    it('ChatConversationHeader hides CONNECTED badge, shows DISCONNECTED badge and group member count', () => {
      const groupConv = {
        conversation_id: 5,
        type: 'GROUP' as const,
        display_name: 'Nhóm IT4409',
        member_count: 6,
      }
      const { rerender } = render(
        <ChatConversationHeader
          conversation={groupConv}
          status="CONNECTED"
          detailsOpen={false}
          onToggleDetails={vi.fn()}
        />
      )

      expect(screen.getByText('Nhóm IT4409')).toBeInTheDocument()
      expect(screen.getByText('6 thành viên')).toBeInTheDocument()
      expect(screen.queryByText('Đã kết nối')).not.toBeInTheDocument()

      rerender(
        <ChatConversationHeader
          conversation={groupConv}
          status="DISCONNECTED"
          detailsOpen={true}
          onToggleDetails={vi.fn()}
        />
      )
      expect(screen.getByText('Mất kết nối realtime')).toBeInTheDocument()
    })

    it('ChatMessageList marks jumbo emoji, optimistic messages, group sender names, and opens image lightbox', () => {
      const messages = [
        {
          message_id: 1,
          sender_id: 2,
          sender_name: 'Minh',
          content: 'Chào nhóm',
          created_at: '2026-12-19T10:00:00Z',
        },
        {
          message_id: 2,
          sender_id: 1,
          sender_name: 'An',
          content: '😀',
          created_at: '2026-12-19T10:01:00Z',
        },
        {
          message_id: -50,
          sender_id: 1,
          sender_name: 'An',
          content: 'Đang gửi…',
          created_at: '2026-12-19T10:02:00Z',
        },
        {
          message_id: 3,
          sender_id: 2,
          sender_name: 'Minh',
          content: 'đã gửi một ảnh',
          media_urls: ['https://example.com/photo.png'],
          created_at: '2026-12-19T10:03:00Z',
        },
      ]
      render(
        <ChatMessageList
          allMessages={messages}
          currentUserId={1}
          activeConv={{ conversation_id: 5, type: 'GROUP', display_name: 'Nhóm IT4409' }}
          isLoading={false}
          isError={false}
          messagesEndRef={createRef()}
          onReply={vi.fn()}
          onRecall={vi.fn()}
          onRetry={vi.fn()}
        />
      )

      expect(screen.getAllByText('Minh').length).toBeGreaterThanOrEqual(1)
      expect(screen.getByText('😀').closest('[data-emoji-only]')).not.toBeNull()
      expect(screen.getByText('Đang gửi…').closest('[data-optimistic]')).not.toBeNull()
      expect(screen.queryByText('đã gửi một ảnh')).not.toBeInTheDocument()

      fireEvent.click(screen.getByRole('button', { name: 'Xem ảnh' }))
      expect(screen.getByRole('link', { name: 'Tải ảnh về' })).toBeInTheDocument()
    })

    it('ChatMessageList stacks image independently from text bubble and places reply quote above image', () => {
      const messages = [
        {
          message_id: 10,
          sender_id: 2,
          sender_name: 'Lan',
          content: 'Slide chương 3 đây nhé',
          created_at: '2026-12-19T10:00:00Z',
        },
        {
          message_id: 11,
          sender_id: 1,
          sender_name: 'An',
          content: 'phần này ko hiểu, ae nào giải thích cho tôi với',
          media_urls: ['https://example.com/slide.png'],
          reply_to_message: {
            message_id: 10,
            sender_name: 'Lan',
            content_preview: 'Slide chương 3 đây nhé',
          },
          created_at: '2026-12-19T10:01:00Z',
        },
        {
          message_id: -12,
          sender_id: 1,
          sender_name: 'An',
          content: 'Đang gửi ảnh kèm chữ',
          media_urls: ['https://example.com/pending.png'],
          created_at: '2026-12-19T10:02:00Z',
        },
        {
          message_id: 13,
          sender_id: 2,
          sender_name: 'Lan',
          content: 'đã gửi một ảnh',
          media_urls: ['https://example.com/only.png'],
          created_at: '2026-12-19T10:03:00Z',
        },
      ]

      const { container } = render(
        <ChatMessageList
          allMessages={messages}
          currentUserId={1}
          isLoading={false}
          isError={false}
          messagesEndRef={createRef()}
          onReply={vi.fn()}
          onRecall={vi.fn()}
          onRetry={vi.fn()}
        />
      )

      const imageButtons = screen.getAllByRole('button', { name: 'Xem ảnh' })
      expect(imageButtons).toHaveLength(3)

      // Message 11: reply quote -> standalone image -> separate text bubble
      const row11 = container.querySelector('[data-message-id="11"]')!
      const replyBtn = row11.querySelector('button')!
      const imgBtn11 = imageButtons[0]
      const caption11 = screen.getByText('phần này ko hiểu, ae nào giải thích cho tôi với')
      const textBubble11 = caption11.closest('[data-group-pos]')!

      expect(imgBtn11.closest('[data-group-pos]')).toBeNull()
      expect(textBubble11).toHaveAttribute('data-mine', 'true')
      expect(replyBtn.compareDocumentPosition(imgBtn11) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
      expect(imgBtn11.compareDocumentPosition(textBubble11) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()

      // Message -12: optimistic flag on outer stack only, not duplicated on inner text bubble
      const pendingCaption = screen.getByText('Đang gửi ảnh kèm chữ')
      const pendingBubble = pendingCaption.closest('[data-group-pos]')!
      expect(imageButtons[1].closest('[data-optimistic]')).not.toBeNull()
      expect(pendingBubble).not.toHaveAttribute('data-optimistic')

      // Message 13: image-only omits text bubble
      const row13 = container.querySelector('[data-message-id="13"]')!
      expect(row13.querySelector('[data-group-pos]')).toBeNull()
    })

    it('ChatComposer sends on Enter and inserts newline on Shift+Enter', async () => {
      const onSend = vi.fn().mockResolvedValue(true)
      render(
        <ChatComposer
          replyTo={null}
          onClearReply={vi.fn()}
          onSend={onSend}
          onSendTyping={vi.fn()}
        />
      )
      const textarea = screen.getByPlaceholderText('Nhập tin nhắn…')
      fireEvent.change(textarea, { target: { value: 'Dòng 1' } })
      fireEvent.keyDown(textarea, { key: 'Enter', shiftKey: true })
      expect(onSend).not.toHaveBeenCalled()

      fireEvent.keyDown(textarea, { key: 'Enter', shiftKey: false })
      await waitFor(() => expect(onSend).toHaveBeenCalledWith('Dòng 1', 'TEXT', undefined))
    })

    it('has zero axe accessibility violations on core chat components', async () => {
      const { container } = render(
        <Box>
          <ChatConversationHeader
            conversation={{ conversation_id: 1, type: 'DIRECT', display_name: 'Lan' }}
            status="CONNECTED"
            detailsOpen={false}
            onToggleDetails={vi.fn()}
          />
          <ChatMessageList
            allMessages={[
              {
                message_id: 1,
                sender_id: 2,
                sender_name: 'Lan',
                content: 'Xin chào',
                created_at: '2026-12-19T10:00:00Z',
              },
            ]}
            currentUserId={1}
            isLoading={false}
            isError={false}
            messagesEndRef={createRef()}
            onReply={vi.fn()}
            onRecall={vi.fn()}
            onRetry={vi.fn()}
          />
          <ChatComposer
            replyTo={null}
            onClearReply={vi.fn()}
            onSend={vi.fn().mockResolvedValue(true)}
            onSendTyping={vi.fn()}
          />
        </Box>
      )

      const results = await axe(container)
      expect(results.violations).toHaveLength(0)
    })

    it('virtualizes long message threads (>30 messages) without mounting every row in DOM', () => {
      const longMessages = Array.from({ length: 60 }, (_, idx) => ({
        message_id: idx + 1,
        sender_id: idx % 2 === 0 ? 1 : 2,
        sender_name: idx % 2 === 0 ? 'Tôi' : 'Lan',
        content: `Tin nhắn dài số ${idx + 1}`,
        created_at: new Date(Date.UTC(2026, 11, 19, 10, idx)).toISOString(),
      }))

      const { container } = render(
        <ChatMessageList
          allMessages={longMessages}
          currentUserId={1}
          isLoading={false}
          isError={false}
          messagesEndRef={createRef()}
          onReply={vi.fn()}
          onRecall={vi.fn()}
          onRetry={vi.fn()}
        />
      )

      const renderedRows = container.querySelectorAll('[data-message-id]')
      expect(renderedRows.length).toBeGreaterThan(0)
      expect(renderedRows.length).toBeLessThan(longMessages.length)
    })
  })

  describe('Multi-Image Chat (Composer & MessageList)', () => {
    afterEach(() => {
      vi.restoreAllMocks()
    })

    it('accumulates multiple image selections, removes individual thumbnails, and sends all URLs in one message', async () => {
      const uploadSpy = vi
        .spyOn(mediaUploadService, 'uploadMultipleMedia')
        .mockResolvedValueOnce([
          { url: 'https://cdn.test/img-1.png', type: 'IMAGE' },
          { url: 'https://cdn.test/img-2.png', type: 'IMAGE' },
        ])
        .mockResolvedValueOnce([{ url: 'https://cdn.test/img-3.png', type: 'IMAGE' }])
      const onSend = vi.fn().mockResolvedValue(true)

      const { container } = render(
        <ChatComposer
          replyTo={null}
          onClearReply={vi.fn()}
          onSend={onSend}
          onSendTyping={vi.fn()}
        />
      )

      const fileInput = container.querySelector<HTMLInputElement>('input[type="file"]')!
      expect(fileInput).toHaveAttribute('multiple')

      fireEvent.change(fileInput, {
        target: {
          files: [
            new File(['a'], '1.png', { type: 'image/png' }),
            new File(['b'], '2.png', { type: 'image/png' }),
          ],
        },
      })
      await waitFor(() => expect(screen.getAllByRole('button', { name: 'Xóa ảnh' })).toHaveLength(2))

      fireEvent.change(fileInput, {
        target: {
          files: [new File(['c'], '3.png', { type: 'image/png' })],
        },
      })
      await waitFor(() => expect(screen.getAllByRole('button', { name: 'Xóa ảnh' })).toHaveLength(3))

      expect(uploadSpy).toHaveBeenNthCalledWith(1, expect.any(Array), 'CHAT')
      expect(uploadSpy).toHaveBeenNthCalledWith(2, expect.any(Array), 'CHAT')

      // Remove middle thumbnail
      fireEvent.click(screen.getAllByRole('button', { name: 'Xóa ảnh' })[1])
      expect(screen.getAllByRole('button', { name: 'Xóa ảnh' })).toHaveLength(2)

      fireEvent.click(screen.getByRole('button', { name: 'Gửi' }))
      await waitFor(() =>
        expect(onSend).toHaveBeenCalledWith('đã gửi một ảnh', 'IMAGE', [
          'https://cdn.test/img-1.png',
          'https://cdn.test/img-3.png',
        ])
      )
    })

    it('truncates selections above 10 images, warns user, disables upload button at limit, and blocks Enter while uploading', async () => {
      let resolveUpload!: (items: Array<{ url: string; type: 'IMAGE' }>) => void
      const uploadSpy = vi.spyOn(mediaUploadService, 'uploadMultipleMedia').mockImplementation(
        () =>
          new Promise((resolve) => {
            resolveUpload = resolve
          })
      )
      const warnSpy = vi.spyOn(toast, 'warning').mockReturnValue('warn-id')
      const onSend = vi.fn().mockResolvedValue(true)

      const { container } = render(
        <ChatComposer
          replyTo={null}
          onClearReply={vi.fn()}
          onSend={onSend}
          onSendTyping={vi.fn()}
        />
      )

      const fileInput = container.querySelector<HTMLInputElement>('input[type="file"]')!
      const twelveFiles = Array.from(
        { length: 12 },
        (_, i) => new File([`img-${i}`], `${i + 1}.png`, { type: 'image/png' })
      )

      fireEvent.change(fileInput, { target: { files: twelveFiles } })

      expect(warnSpy).toHaveBeenCalledWith(
        'Chỉ thêm 10 ảnh (bỏ qua 2 ảnh vượt giới hạn 10 ảnh).'
      )
      expect(uploadSpy).toHaveBeenCalledTimes(1)
      expect(uploadSpy.mock.calls[0]?.[0]).toHaveLength(10)

      // Enter is blocked while upload is still in flight
      const textarea = screen.getByPlaceholderText('Nhập tin nhắn…')
      fireEvent.change(textarea, { target: { value: 'Đợi up ảnh' } })
      fireEvent.keyDown(textarea, { key: 'Enter', shiftKey: false })
      expect(onSend).not.toHaveBeenCalled()

      await act(async () => {
        resolveUpload(
          Array.from({ length: 10 }, (_, i) => ({
            url: `https://cdn.test/batch-${i + 1}.png`,
            type: 'IMAGE' as const,
          }))
        )
      })

      await waitFor(() =>
        expect(screen.getAllByRole('button', { name: 'Xóa ảnh' })).toHaveLength(10)
      )
      expect(screen.getByRole('button', { name: 'Đính kèm hình ảnh' })).toBeDisabled()
    })

    it('renders 2-column grid for multi-image messages, navigates lightbox with Prev/Next, and passes axe', async () => {
      const urls = [
        'https://cdn.test/m1.png',
        'https://cdn.test/m2.png',
        'https://cdn.test/m3.png',
      ]
      const { container } = render(
        <ChatMessageList
          allMessages={[
            {
              message_id: 201,
              sender_id: 1,
              sender_name: 'An',
              content: 'Gửi 3 ảnh bài tập',
              message_type: 'IMAGE',
              media_urls: urls,
              created_at: '2026-12-19T10:00:00Z',
            },
          ]}
          currentUserId={1}
          isLoading={false}
          isError={false}
          messagesEndRef={createRef()}
          onReply={vi.fn()}
          onRecall={vi.fn()}
          onRetry={vi.fn()}
        />
      )

      expect(screen.getByRole('button', { name: 'Xem ảnh 1 / 3' })).toBeInTheDocument()
      expect(screen.getByRole('button', { name: 'Xem ảnh 2 / 3' })).toBeInTheDocument()
      expect(screen.getByRole('button', { name: 'Xem ảnh 3 / 3' })).toBeInTheDocument()
      expect(screen.getByText('Gửi 3 ảnh bài tập')).toBeInTheDocument()

      const results = await axe(container)
      expect(results.violations).toHaveLength(0)

      // Open lightbox at 2nd image
      fireEvent.click(screen.getByRole('button', { name: 'Xem ảnh 2 / 3' }))
      expect(screen.getByText('2 / 3')).toBeInTheDocument()
      expect(screen.getByRole('link', { name: 'Tải ảnh về' })).toHaveAttribute('href', urls[1])

      // Next -> 3 / 3
      fireEvent.click(screen.getByRole('button', { name: 'Ảnh tiếp theo' }))
      expect(screen.getByText('3 / 3')).toBeInTheDocument()
      expect(screen.getByRole('link', { name: 'Tải ảnh về' })).toHaveAttribute('href', urls[2])
      expect(screen.getByRole('button', { name: 'Ảnh tiếp theo' })).toBeDisabled()

      // Prev -> 2 / 3
      fireEvent.click(screen.getByRole('button', { name: 'Ảnh trước' }))
      expect(screen.getByText('2 / 3')).toBeInTheDocument()
      expect(screen.getByRole('link', { name: 'Tải ảnh về' })).toHaveAttribute('href', urls[1])
    })
  })
})
