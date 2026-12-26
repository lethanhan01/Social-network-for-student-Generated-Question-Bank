import { afterEach, describe, expect, it, vi } from 'vitest'
import { render, screen, userEvent, waitFor } from '@test-utils'
import { chatService } from '@/services/chat.service'
import { relationshipService } from '@/services/relationship.service'
import { useAuthStore } from '@/stores/authStore'
import { NewChatModal } from './NewChatModal'
import { UserPicker } from '@/components/portal/UserPicker'

describe('Group Candidates Picker (NewChatModal & UserPicker)', () => {
  afterEach(() => {
    vi.restoreAllMocks()
    useAuthStore.getState().clearAuth()
  })

  it('GROUP mode fetches candidates, displays relationship badges, supports Load More, and creates group with >=2 members', async () => {
    const user = userEvent.setup()
    const onCreated = vi.fn()
    const onClose = vi.fn()

    vi.spyOn(relationshipService, 'getMyFriends').mockResolvedValue({ items: [] })
    const candidatesSpy = vi
      .spyOn(chatService, 'getGroupCandidates')
      .mockResolvedValueOnce({
        items: [
          {
            user_id: 11,
            full_name: 'Nguyễn An',
            friend: true,
            following: true,
            follower: false,
          },
          {
            user_id: 12,
            full_name: '',
            friend: false,
            following: false,
            follower: true,
          },
        ],
        pagination: { has_next: true, after: 12 },
      })
      .mockResolvedValueOnce({
        items: [
          {
            user_id: 13,
            full_name: 'Trần Bình',
            friend: true,
            following: false,
            follower: false,
          },
        ],
        pagination: { has_next: false },
      })

    const createGroupSpy = vi.spyOn(chatService, 'createGroupConversation').mockResolvedValue({
      conversation_id: 777,
    })

    render(<NewChatModal open={true} onClose={onClose} onCreated={onCreated} />)

    await user.click(screen.getByRole('radio', { name: /tạo nhóm chat/i }))

    expect(await screen.findByText('Nguyễn An')).toBeInTheDocument()
    expect(screen.getByText('Bạn bè')).toBeInTheDocument()
    expect(screen.getByText('Đang theo dõi')).toBeInTheDocument()
    expect(screen.getByText('Người theo dõi')).toBeInTheDocument()
    expect(screen.getByText('Bạn học SQB')).toBeInTheDocument()

    expect(candidatesSpy).toHaveBeenCalledWith(
      { search: undefined, after: undefined, limit: 20 },
      expect.objectContaining({ signal: expect.any(AbortSignal) })
    )

    // Load more candidates
    await user.click(screen.getByRole('button', { name: 'Tải thêm ứng viên' }))
    expect(await screen.findByText('Trần Bình')).toBeInTheDocument()
    expect(candidatesSpy).toHaveBeenNthCalledWith(
      2,
      { search: undefined, after: 12, limit: 20 },
      expect.objectContaining({ signal: expect.any(AbortSignal) })
    )

    // Select 2 members across pages
    await user.click(screen.getByRole('button', { name: /nguyễn an/i }))
    await user.click(screen.getByRole('button', { name: /trần bình/i }))

    // Enter group name and submit
    const nameInput = screen.getByLabelText('Tên nhóm')
    await user.type(nameInput, 'Nhóm Ôn Thi HUST')
    await user.click(screen.getByRole('button', { name: /tạo nhóm \(2\)/i }))

    await waitFor(() =>
      expect(createGroupSpy).toHaveBeenCalledWith({
        name: 'Nhóm Ôn Thi HUST',
        member_ids: [11, 13],
      })
    )
    expect(onCreated).toHaveBeenCalledWith(777)
    expect(onClose).toHaveBeenCalledTimes(1)
  })

  it('UserPicker with conversationId fetches group candidates immediately and renders relationship badges', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    useAuthStore
      .getState()
      .setAuth({ user_id: 1, username: 'me', fullName: 'Me', roles: ['STUDENT'] }, 'tok')

    const candidatesSpy = vi
      .spyOn(chatService, 'getGroupCandidates')
      .mockResolvedValueOnce({
        items: [
          {
            user_id: 21,
            full_name: 'Lê Cường',
            friend: true,
            following: true,
            follower: true,
          },
        ],
        pagination: { has_next: true, after: 21 },
      })
      .mockResolvedValueOnce({
        items: [
          {
            user_id: 22,
            full_name: 'Phạm Dung',
            friend: false,
            following: true,
            follower: false,
          },
        ],
        pagination: { has_next: false },
      })

    render(
      <UserPicker
        conversationId={55}
        selected={[]}
        onChange={onChange}
        excluded={[]}
      />
    )

    expect(await screen.findByText('Lê Cường')).toBeInTheDocument()
    expect(screen.getByText('Bạn bè')).toBeInTheDocument()
    expect(screen.getByText('Đang theo dõi')).toBeInTheDocument()
    expect(screen.getByText('Người theo dõi')).toBeInTheDocument()

    expect(candidatesSpy).toHaveBeenCalledWith(
      { conversation_id: 55, search: undefined, after: undefined, limit: 20 },
      expect.objectContaining({ signal: expect.any(AbortSignal) })
    )

    await user.click(screen.getByRole('button', { name: 'Tải thêm' }))
    expect(await screen.findByText('Phạm Dung')).toBeInTheDocument()
    expect(candidatesSpy).toHaveBeenNthCalledWith(
      2,
      { conversation_id: 55, search: undefined, after: 21, limit: 20 },
      expect.objectContaining({ signal: expect.any(AbortSignal) })
    )

    await user.click(screen.getByRole('button', { name: /lê cường/i }))
    expect(onChange).toHaveBeenCalledWith([{ id: 21, name: 'Lê Cường' }])
  })
})
