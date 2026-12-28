import { beforeEach, describe, expect, it, vi } from 'vitest'
import { axe } from 'jest-axe'
import { render, screen, userEvent, waitFor, within } from '@test-utils'
import { chatService } from '@/services/chat.service'
import { relationshipService } from '@/services/relationship.service'
import { useAuthStore } from '@/stores/authStore'
import { toast } from '@/lib/toast'
import i18n from '@/lib/i18n'
import type { ConversationDto, MessageDto } from '@/types'
import { ChatConversationView } from '@/components/chat/ChatConversationView'
import { ChatPortalActions } from './ChatPortalActions'

vi.mock('@/lib/toast', () => ({
  toast: { success: vi.fn(), error: vi.fn() },
}))

const DIRECT_CONV: ConversationDto = {
  conversation_id: 12,
  type: 'DIRECT',
  display_name: 'TS. Trần Hoàng Hải',
}

const GROUP_CONV: ConversationDto = {
  conversation_id: 24,
  type: 'GROUP',
  display_name: 'Nhóm Ôn Thi IT4409',
  member_count: 2,
}

const SAMPLE_MESSAGES: MessageDto[] = [
  {
    message_id: 101,
    sender_id: 42,
    sender_name: 'TS. Trần Hoàng Hải',
    content: 'Gửi em đề cương ôn tập chương 3',
    message_type: 'TEXT',
    created_at: '2026-12-28T08:00:00Z',
  },
  {
    message_id: 102,
    sender_id: 1,
    sender_name: 'Nguyễn Văn An',
    content: 'Em gửi ảnh bài giải nhé',
    message_type: 'IMAGE',
    media_urls: ['https://cdn.example/img-1.jpg', 'https://cdn.example/img-2.jpg'],
    created_at: '2026-12-28T08:05:00Z',
  },
  {
    message_id: 103,
    sender_id: 42,
    sender_name: 'TS. Trần Hoàng Hải',
    content: 'Tin nhắn đề cương đã thu hồi',
    message_type: 'IMAGE',
    media_urls: ['https://cdn.example/revoked.jpg'],
    revoked: true,
    created_at: '2026-12-28T08:10:00Z',
  },
  {
    message_id: 104,
    sender_id: 42,
    sender_name: 'TS. Trần Hoàng Hải',
    content: 'Ảnh slide mới nhất',
    message_type: 'IMAGE',
    media_urls: ['https://cdn.example/img-3.jpg'],
    created_at: '2026-12-28T08:15:00Z',
  },
]

describe('ChatPortalActions', () => {
  beforeEach(async () => {
    vi.restoreAllMocks()
    useAuthStore.getState().setAuth(
      {
        user_id: 1,
        username: 'an',
        fullName: 'Nguyễn Văn An',
        role: 'STUDENT',
      },
      'token'
    )
    await i18n.changeLanguage('vi')
    vi.spyOn(relationshipService, 'getRelationshipStats').mockResolvedValue({
      relationship_with_me: { blocked: false },
    })
  })

  it('links to peer profile via /conversations/:id/members for DIRECT chat', async () => {
    vi.spyOn(chatService, 'getGroupMembers').mockResolvedValue([
      { user_id: 1, full_name: 'Nguyễn Văn An' },
      { user_id: 42, full_name: 'TS. Trần Hoàng Hải' },
    ])

    const { container } = render(
      <ChatPortalActions
        conversationId={12}
        conversation={DIRECT_CONV}
        onClose={vi.fn()}
        messages={[]}
      />,
      { initialEntries: ['/messages/12'] }
    )

    const profileLink = await screen.findByRole('link', { name: 'Trang cá nhân' })
    expect(profileLink).toHaveAttribute('href', '/profile/42')
    expect(await axe(container)).toHaveNoViolations()
  })

  it('falls back to peer sender_id from loaded messages when /members fails', async () => {
    vi.spyOn(chatService, 'getGroupMembers').mockRejectedValue(new Error('Forbidden'))

    render(
      <ChatPortalActions
        conversationId={12}
        conversation={DIRECT_CONV}
        onClose={vi.fn()}
        messages={SAMPLE_MESSAGES}
      />,
      { initialEntries: ['/messages/12'] }
    )

    const profileLink = await screen.findByRole('link', { name: 'Trang cá nhân' })
    expect(profileLink).toHaveAttribute('href', '/profile/42')
  })

  it('searches loaded messages accent-insensitively, skips revoked, jumps on click, and loads older', async () => {
    vi.spyOn(chatService, 'getGroupMembers').mockResolvedValue([
      { user_id: 1, full_name: 'Nguyễn Văn An' },
      { user_id: 42, full_name: 'TS. Trần Hoàng Hải' },
    ])
    const onJumpToMessage = vi.fn()
    const onLoadMore = vi.fn()
    const user = userEvent.setup()

    render(
      <ChatPortalActions
        conversationId={12}
        conversation={DIRECT_CONV}
        onClose={vi.fn()}
        messages={SAMPLE_MESSAGES}
        hasNextPage
        onLoadMore={onLoadMore}
        onJumpToMessage={onJumpToMessage}
      />,
      { initialEntries: ['/messages/12'] }
    )

    await user.click(screen.getByRole('button', { name: 'Tìm kiếm' }))
    const searchInput = screen.getByRole('searchbox', { name: 'Tìm kiếm trong hội thoại' })
    await user.type(searchInput, 'de cuong')

    expect(screen.getByText('1 kết quả')).toBeInTheDocument()
    expect(screen.queryByText(/đã thu hồi/i)).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: /Gửi em đề cương ôn tập chương 3/i }))
    expect(onJumpToMessage).toHaveBeenCalledWith(101)

    await user.click(screen.getByRole('button', { name: 'Tải thêm tin nhắn cũ' }))
    expect(onLoadMore).toHaveBeenCalledTimes(1)
  })

  it('renders non-revoked images newest-first in media grid and opens shared lightbox', async () => {
    vi.spyOn(chatService, 'getGroupMembers').mockResolvedValue([
      { user_id: 1, full_name: 'Nguyễn Văn An' },
      { user_id: 42, full_name: 'TS. Trần Hoàng Hải' },
    ])
    const onPreviewImages = vi.fn()
    const user = userEvent.setup()

    render(
      <ChatPortalActions
        conversationId={12}
        conversation={DIRECT_CONV}
        onClose={vi.fn()}
        messages={SAMPLE_MESSAGES}
        onPreviewImages={onPreviewImages}
      />,
      { initialEntries: ['/messages/12'] }
    )

    await user.click(screen.getByRole('button', { name: 'File phương tiện (3)' }))
    const secondImageBtn = await screen.findByRole('button', { name: 'Xem ảnh 2 / 3' })
    await user.click(secondImageBtn)

    expect(onPreviewImages).toHaveBeenCalledWith(
      [
        'https://cdn.example/img-3.jpg',
        'https://cdn.example/img-1.jpg',
        'https://cdn.example/img-2.jpg',
      ],
      1
    )
  })

  it('confirms and blocks a DIRECT peer user, keeping the view open', async () => {
    vi.spyOn(chatService, 'getGroupMembers').mockResolvedValue([
      { user_id: 1, full_name: 'Nguyễn Văn An' },
      { user_id: 42, full_name: 'TS. Trần Hoàng Hải' },
    ])
    const blockSpy = vi
      .spyOn(relationshipService, 'blockUser')
      .mockResolvedValue({})
    const user = userEvent.setup()

    render(
      <ChatPortalActions
        conversationId={12}
        conversation={DIRECT_CONV}
        onClose={vi.fn()}
        messages={[]}
      />,
      { initialEntries: ['/messages/12'] }
    )

    await user.click(await screen.findByRole('button', { name: 'Chặn người dùng' }))
    const dialog = screen.getByRole('dialog')
    expect(dialog).toHaveAccessibleName('Chặn TS. Trần Hoàng Hải?')
    await user.click(within(dialog).getByRole('button', { name: 'Xác nhận' }))

    await waitFor(() => expect(blockSpy).toHaveBeenCalledWith(42))
    expect(toast.success).toHaveBeenCalledWith('Đã chặn TS. Trần Hoàng Hải')
  })

  it('shows unblock action when peer is already blocked and calls unblockUser on confirm', async () => {
    vi.spyOn(chatService, 'getGroupMembers').mockResolvedValue([
      { user_id: 1, full_name: 'Nguyễn Văn An' },
      { user_id: 42, full_name: 'TS. Trần Hoàng Hải' },
    ])
    vi.spyOn(relationshipService, 'getRelationshipStats').mockResolvedValue({
      relationship_with_me: { blocked: true },
    })
    const unblockSpy = vi
      .spyOn(relationshipService, 'unblockUser')
      .mockResolvedValue({})
    const user = userEvent.setup()

    render(
      <ChatPortalActions
        conversationId={12}
        conversation={DIRECT_CONV}
        onClose={vi.fn()}
        messages={[]}
      />,
      { initialEntries: ['/messages/12'] }
    )

    await user.click(await screen.findByRole('button', { name: 'Bỏ chặn người dùng' }))
    const dialog = screen.getByRole('dialog')
    expect(dialog).toHaveAccessibleName('Bỏ chặn TS. Trần Hoàng Hải?')
    await user.click(within(dialog).getByRole('button', { name: 'Xác nhận' }))

    await waitFor(() => expect(unblockSpy).toHaveBeenCalledWith(42))
    expect(toast.success).toHaveBeenCalledWith('Đã bỏ chặn TS. Trần Hoàng Hải')
  })

  it('shows search and media for GROUP chat while hiding profile and block actions', async () => {
    vi.spyOn(chatService, 'getGroupMembers').mockResolvedValue([
      { user_id: 1, full_name: 'Nguyễn Văn An' },
      { user_id: 9, full_name: 'Mai Anh' },
    ])

    const { container } = render(
      <ChatPortalActions
        conversationId={24}
        conversation={GROUP_CONV}
        onClose={vi.fn()}
        messages={SAMPLE_MESSAGES}
      />,
      { initialEntries: ['/messages/24'] }
    )

    expect(await screen.findByRole('button', { name: 'Thành viên (2)' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Tìm kiếm trong hội thoại' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'File phương tiện (3)' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Quản trị nhóm chat' })).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Trang cá nhân' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /chặn người dùng/i })).not.toBeInTheDocument()
    expect(await axe(container)).toHaveNoViolations()
  })

  it('wires ChatConversationView drawer search (closes narrow Drawer on jump) and media lightbox', async () => {
    vi.spyOn(chatService, 'getConversations').mockResolvedValue({
      items: [DIRECT_CONV],
      pagination: { has_next: false },
    })
    vi.spyOn(chatService, 'getMessages').mockResolvedValue({
      conversation_id: 12,
      messages: [...SAMPLE_MESSAGES].reverse(),
      pagination: { has_next: false },
    })
    vi.spyOn(chatService, 'getGroupMembers').mockResolvedValue([
      { user_id: 1, full_name: 'Nguyễn Văn An' },
      { user_id: 42, full_name: 'TS. Trần Hoàng Hải' },
    ])
    vi.spyOn(chatService, 'getConversationsPresence').mockResolvedValue([])
    const user = userEvent.setup()

    render(
      <ChatConversationView
        conversationId={12}
        onOpenNewChat={vi.fn()}
        connectionStatus="CONNECTED"
        typingUsers={{}}
        onSendTyping={vi.fn()}
      />,
      { initialEntries: ['/messages/12'] }
    )

    expect(await screen.findByText('Gửi em đề cương ôn tập chương 3')).toBeInTheDocument()

    // Open details drawer (jsdom matchMedia defaults to narrow viewport -> Drawer overlay)
    await user.click(screen.getByRole('button', { name: 'Thông tin hội thoại' }))
    await user.click(await screen.findByRole('button', { name: 'File phương tiện (3)' }))
    await user.click(screen.getByRole('button', { name: 'Xem ảnh 1 / 3' }))

    const downloadLink = await screen.findByRole('link', { name: 'Tải ảnh về' })
    expect(downloadLink).toHaveAttribute('href', 'https://cdn.example/img-3.jpg')

    // Close lightbox, then search and jump -> narrow Drawer auto-closes
    await user.keyboard('{Escape}')
    await waitFor(() =>
      expect(screen.queryByRole('link', { name: 'Tải ảnh về' })).not.toBeInTheDocument()
    )

    await user.click(screen.getByRole('button', { name: 'Tìm kiếm' }))
    await user.type(
      screen.getByRole('searchbox', { name: 'Tìm kiếm trong hội thoại' }),
      'de cuong'
    )
    await user.click(screen.getByRole('button', { name: /Gửi em đề cương ôn tập chương 3/i }))

    await waitFor(() =>
      expect(screen.queryByRole('searchbox', { name: 'Tìm kiếm trong hội thoại' })).not.toBeInTheDocument()
    )
  })
})
