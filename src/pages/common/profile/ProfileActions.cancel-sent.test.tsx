import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, userEvent, waitFor } from '@test-utils'
import { relationshipService } from '@/services/relationship.service'
import type { ProfileResponse } from '@/types'
import { ProfileActions } from './ProfileActions'

vi.mock('@/services/relationship.service', () => ({
  relationshipService: {
    getRelationshipStats: vi.fn(),
    getSentFriendRequests: vi.fn(),
    sendFriendRequest: vi.fn(),
    cancelSentFriendRequest: vi.fn(),
    unfriend: vi.fn(),
    blockUser: vi.fn(),
    unblockUser: vi.fn(),
    followUser: vi.fn(),
    unfollowUser: vi.fn(),
  },
}))

const TARGET_PROFILE: ProfileResponse = {
  user_id: 205,
  full_name: 'Lê Thu Trang',
  role: 'STUDENT',
  relationships: {
    is_friend: false,
    is_following: false,
    friend_request_status: 'PENDING',
  },
}

describe('ProfileActions — Cancel Sent Friend Request', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(relationshipService.getRelationshipStats).mockResolvedValue({
      relationship_with_me: {
        friend: false,
        following: false,
        blocked: false,
        friend_request_status: 'PENDING',
      },
    })
  })

  it('enables cancel button and calls cancelSentFriendRequest(userId) when pending request was sent by me', async () => {
    vi.mocked(relationshipService.getSentFriendRequests).mockResolvedValue({
      items: [{ receiver: { user_id: 205, full_name: 'Lê Thu Trang' } }],
      total_sent: 1,
    })
    vi.mocked(relationshipService.cancelSentFriendRequest).mockResolvedValue(undefined)
    const user = userEvent.setup()

    render(
      <ProfileActions profile={TARGET_PROFILE} myRole="STUDENT" onReport={vi.fn()} />,
      { initialEntries: ['/profile/205'] }
    )

    const cancelBtn = await screen.findByRole('button', { name: 'Hủy lời mời' })
    expect(cancelBtn).toBeEnabled()

    await user.click(cancelBtn)

    await waitFor(() => {
      expect(relationshipService.cancelSentFriendRequest).toHaveBeenCalledWith(205)
    })
    expect(await screen.findByText('Đã hủy lời mời kết bạn')).toBeInTheDocument()
  })

  it('renders link to /friends?tab=RECEIVED and never calls cancelSentFriendRequest when pending request is incoming', async () => {
    vi.mocked(relationshipService.getSentFriendRequests).mockResolvedValue({
      items: [{ receiver: { user_id: 999, full_name: 'Người khác' } }],
      total_sent: 1,
    })

    render(
      <ProfileActions profile={TARGET_PROFILE} myRole="STUDENT" onReport={vi.fn()} />,
      { initialEntries: ['/profile/205'] }
    )

    const receivedLink = await screen.findByRole('link', { name: 'Lời mời đã nhận' })
    expect(receivedLink).toHaveAttribute('href', '/friends?tab=RECEIVED')
    expect(screen.queryByRole('button', { name: 'Hủy lời mời' })).not.toBeInTheDocument()
    expect(relationshipService.cancelSentFriendRequest).not.toHaveBeenCalled()
  })
})
