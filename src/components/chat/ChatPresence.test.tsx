import { afterEach, describe, expect, it, vi } from 'vitest'
import { axe } from 'jest-axe'
import { Box } from '@mantine/core'
import { createTestQueryClient, render, screen, waitFor } from '@test-utils'
import { chatService } from '@/services/chat.service'
import { queryKeys } from '@/lib/query-keys'
import { ChatSidebar } from './ChatSidebar'
import { ChatConversationHeader } from './ChatConversationHeader'
import { ChatConversationView } from './ChatConversationView'

describe('Chat Online Presence & Invitations Entry', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('ChatSidebar sends only DIRECT conversation IDs to presence API, shows online dot for active=true, hides for active=false', async () => {
    vi.spyOn(chatService, 'getGroupInvitations').mockResolvedValue({
      items: [{ invitation_id: 1, group_name: 'Nhóm A', inviter_name: 'An' }],
      pagination: { has_next: false },
    })

    vi.spyOn(chatService, 'getConversations').mockResolvedValue({
      items: [
        { conversation_id: 30, type: 'DIRECT', display_name: 'Bạn Online' },
        { conversation_id: 10, type: 'DIRECT', display_name: 'Bạn Offline' },
        { conversation_id: 20, type: 'GROUP', display_name: 'Nhóm Học Tập', member_count: 5 },
      ],
      pagination: { has_next: false },
    })

    const presenceSpy = vi.spyOn(chatService, 'getConversationsPresence').mockResolvedValue([
      { conversation_id: 10, active: false },
      { conversation_id: 30, active: true },
    ])

    const { container } = render(
      <ChatSidebar onSelectConversation={vi.fn()} onOpenNewChat={vi.fn()} />
    )

    expect(await screen.findByText('Bạn Online')).toBeInTheDocument()
    expect(screen.getByText('Bạn Offline')).toBeInTheDocument()
    expect(screen.getByText('Nhóm Học Tập')).toBeInTheDocument()

    await waitFor(() =>
      expect(presenceSpy).toHaveBeenCalledWith(
        [10, 30],
        expect.objectContaining({ signal: expect.any(AbortSignal) })
      )
    )

    // Only one online indicator (for Bạn Online)
    const onlineIndicators = await screen.findAllByLabelText('Đang hoạt động')
    expect(onlineIndicators).toHaveLength(1)

    // Invitations trigger button exists
    expect(
      screen.getByRole('button', { name: 'Lời mời tham gia nhóm' })
    ).toBeInTheDocument()

    const results = await axe(container)
    expect(results.violations).toHaveLength(0)
  })

  it('ChatConversationHeader shows Đang hoạt động when isOnline=true and directChat when isOnline=false', async () => {
    const directConv = {
      conversation_id: 30,
      type: 'DIRECT' as const,
      display_name: 'Lan Anh',
    }

    const { container, rerender } = render(
      <Box>
        <ChatConversationHeader
          conversation={directConv}
          status="CONNECTED"
          detailsOpen={false}
          onToggleDetails={vi.fn()}
          isOnline={true}
        />
      </Box>
    )

    expect(screen.getByText('Đang hoạt động')).toBeInTheDocument()
    const results = await axe(container)
    expect(results.violations).toHaveLength(0)

    rerender(
      <Box>
        <ChatConversationHeader
          conversation={directConv}
          status="CONNECTED"
          detailsOpen={false}
          onToggleDetails={vi.fn()}
          isOnline={false}
        />
      </Box>
    )
    expect(screen.getByText('Nhắn tin trực tiếp')).toBeInTheDocument()
    expect(screen.queryByText('Đang hoạt động')).not.toBeInTheDocument()
  })

  it('ChatConversationView queries presence for active DIRECT conversation and renders online status in header', async () => {
    const queryClient = createTestQueryClient()
    queryClient.setQueryData(queryKeys.conversations.infiniteList(), {
      pageParams: [undefined],
      pages: [
        {
          items: [{ conversation_id: 42, type: 'DIRECT', display_name: 'Minh Quân' }],
          pagination: { has_next: false },
        },
      ],
    })
    vi.spyOn(chatService, 'getMessages').mockResolvedValue({
      conversation_id: 42,
      messages: [],
      pagination: { has_next: false },
    })
    const presenceSpy = vi.spyOn(chatService, 'getConversationsPresence').mockResolvedValue([
      { conversation_id: 42, active: true },
    ])

    render(
      <ChatConversationView
        conversationId={42}
        onOpenNewChat={vi.fn()}
        connectionStatus="CONNECTED"
        typingUsers={{}}
        onSendTyping={vi.fn()}
      />,
      { queryClient }
    )

    await waitFor(() =>
      expect(presenceSpy).toHaveBeenCalledWith(
        [42],
        expect.objectContaining({ signal: expect.any(AbortSignal) })
      )
    )
    expect(await screen.findByText('Đang hoạt động')).toBeInTheDocument()
  })
})
