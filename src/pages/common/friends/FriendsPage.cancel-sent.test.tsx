import { describe, it, expect, vi, beforeEach } from 'vitest'
import { axe } from 'jest-axe'
import { render, screen, userEvent, waitFor } from '@test-utils'
import { relationshipService } from '@/services/relationship.service'
import FriendsPage from './FriendsPage'

vi.mock('@/services/relationship.service', () => ({
  relationshipService: {
    getMyFriends: vi.fn(),
    getReceivedFriendRequests: vi.fn(),
    getSentFriendRequests: vi.fn(),
    getBlockedUsers: vi.fn(),
    getFollowing: vi.fn(),
    getFollowers: vi.fn(),
    acceptFriendRequest: vi.fn(),
    declineFriendRequest: vi.fn(),
    cancelSentFriendRequest: vi.fn(),
    unfriend: vi.fn(),
    unblockUser: vi.fn(),
    followUser: vi.fn(),
    unfollowUser: vi.fn(),
  },
}))

describe('FriendsPage — Cancel Sent Friend Request', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(relationshipService.getMyFriends).mockResolvedValue({ items: [] })
    vi.mocked(relationshipService.getReceivedFriendRequests).mockResolvedValue({ items: [] })
    vi.mocked(relationshipService.getBlockedUsers).mockResolvedValue({ items: [] })
    vi.mocked(relationshipService.getSentFriendRequests).mockResolvedValue({
      items: [
        {
          receiver: { user_id: 702, full_name: 'Trần Minh Quân' },
          mutual_friends_count: 3,
        },
      ],
      total_sent: 1,
    })
  })

  it('renders SENT tab with cancel button and calls cancelSentFriendRequest(receiverId) on click', async () => {
    vi.mocked(relationshipService.cancelSentFriendRequest).mockResolvedValue(undefined)
    const user = userEvent.setup()

    render(<FriendsPage />, { initialEntries: ['/friends?tab=SENT'] })

    expect(await screen.findByText('Trần Minh Quân')).toBeInTheDocument()
    const cancelBtn = screen.getByRole('button', { name: 'Hủy lời mời' })
    expect(cancelBtn).toBeEnabled()

    await user.click(cancelBtn)

    await waitFor(() => {
      expect(relationshipService.cancelSentFriendRequest).toHaveBeenCalledWith(702)
    })
    expect(await screen.findByText('Đã hủy lời mời kết bạn')).toBeInTheDocument()
  })

  it('handles 404/410 error cleanly with an error toast and invalidates relationship queries', async () => {
    const expiredError = {
      isAxiosError: true,
      response: {
        status: 410,
        data: { message: 'Lời mời kết bạn không còn tồn tại' },
      },
    }
    vi.mocked(relationshipService.cancelSentFriendRequest).mockRejectedValue(expiredError)
    const user = userEvent.setup()

    render(<FriendsPage />, { initialEntries: ['/friends?tab=SENT'] })

    expect(await screen.findByText('Trần Minh Quân')).toBeInTheDocument()
    const initialCalls = vi.mocked(relationshipService.getSentFriendRequests).mock.calls.length

    await user.click(screen.getByRole('button', { name: 'Hủy lời mời' }))

    expect(await screen.findByText('Lời mời kết bạn không còn tồn tại')).toBeInTheDocument()
    await waitFor(() => {
      expect(vi.mocked(relationshipService.getSentFriendRequests).mock.calls.length).toBeGreaterThan(
        initialCalls
      )
    })
  })

  it('passes jest-axe accessibility check with zero violations on SENT tab', async () => {
    const { container } = render(<FriendsPage />, { initialEntries: ['/friends?tab=SENT'] })

    expect(await screen.findByText('Trần Minh Quân')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Hủy lời mời' })).toBeInTheDocument()

    expect(await axe(container)).toHaveNoViolations()
  })
})
