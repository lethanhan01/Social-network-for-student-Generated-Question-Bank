import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen, userEvent, waitFor } from '@test-utils'
import { StartConversationPanel } from '@/components/chat/StartConversationPanel'
import { ChatPortalActions } from './ChatPortalActions'
import { chatService } from '@/services/chat.service'
import { useAuthStore } from '@/stores/authStore'
import i18n from '@/lib/i18n'

vi.mock('@/lib/toast', () => ({ toast: { success: vi.fn(), error: vi.fn() } }))

describe('Main merge integration', () => {
  beforeEach(async () => {
    vi.restoreAllMocks()
    useAuthStore.getState().clearAuth()
    await i18n.changeLanguage('vi')
    vi.spyOn(chatService, 'getConversations').mockResolvedValue({
      items: [{ conversation_id: 24, display_name: 'Study group', type: 'GROUP' }],
    })
  })

  it('TC-MERGE-01: keeps the profile userId link and creates a conversation only after user confirmation', async () => {
    const user = userEvent.setup()
    const create = vi
      .spyOn(chatService, 'createDirectConversation')
      .mockResolvedValue({ conversation_id: 24 })
    const onCreated = vi.fn()
    render(
      <StartConversationPanel
        targetId={9}
        onCreated={onCreated}
        onBack={vi.fn()}
      />,
      { initialEntries: ['/messages?userId=9'] }
    )
    expect(create).not.toHaveBeenCalled()
    await user.click(
      screen.getByRole('button', { name: i18n.t('social.startConversation') })
    )
    await waitFor(() => expect(onCreated).toHaveBeenCalledWith(24))
    expect(create).toHaveBeenCalledWith({ target_user_id: 9 })
  })

  it('TC-MERGE-02: exposes group administration from the new main chat view', async () => {
    vi.spyOn(chatService, 'getGroupMembers').mockResolvedValue([
      { user_id: 9, full_name: 'Mai Anh' },
    ])
    const user = userEvent.setup()
    render(
      <ChatPortalActions
        conversationId={24}
        conversation={{
          conversation_id: 24,
          type: 'GROUP',
          display_name: 'Study group',
        }}
        onClose={vi.fn()}
      />,
      { initialEntries: ['/messages/24'] }
    )
    await user.click(
      await screen.findByRole('button', { name: 'Thành viên (1)' })
    )
    expect(screen.getByText('Mai Anh')).toBeInTheDocument()
    expect(
      screen.queryByRole('button', { name: /ẩn hội thoại/i })
    ).not.toBeInTheDocument()
    await user.click(
      screen.getByRole('button', { name: 'Quản trị nhóm chat' })
    )
    expect(await screen.findByRole('dialog')).toHaveAccessibleName(
      'Quản trị nhóm chat'
    )
  })
})
