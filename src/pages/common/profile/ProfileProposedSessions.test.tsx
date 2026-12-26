import { beforeEach, describe, expect, it, vi } from 'vitest'
import { Route, Routes } from 'react-router-dom'
import { render, screen, userEvent, waitFor } from '@test-utils'
import { practiceService } from '@/services/practice.service'
import { userService } from '@/services/user.service'
import { gamificationService } from '@/services/gamification.service'
import { postService } from '@/services/post.service'
import { relationshipService } from '@/services/relationship.service'
import { useAuthStore } from '@/stores/authStore'
import { ProfileProposedSessions } from './ProfileProposedSessions'
import ProfilePage from './ProfilePage'

vi.mock('@/services/practice.service', () => ({
  practiceService: {
    getUserProposedSessions: vi.fn(),
  },
}))

vi.mock('@/services/user.service', () => ({
  userService: {
    getMyProfile: vi.fn(),
    getUserProfile: vi.fn(),
    updateMyProfile: vi.fn(),
  },
}))

vi.mock('@/services/gamification.service', () => ({
  gamificationService: {
    getMyBadges: vi.fn(),
    getUserBadges: vi.fn(),
    getAllBadges: vi.fn(),
    getBadgeById: vi.fn(),
  },
}))

vi.mock('@/services/post.service', () => ({
  postService: {
    getUserPosts: vi.fn(),
  },
}))

vi.mock('@/services/relationship.service', () => ({
  relationshipService: {
    getRelationshipStats: vi.fn(),
  },
}))

describe('ProfileProposedSessions', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders user proposed sessions with practice links and supports Load More cursor', async () => {
    const user = userEvent.setup()

    vi.mocked(practiceService.getUserProposedSessions)
      .mockResolvedValueOnce({
        contents: [
          {
            session_id: 11,
            title: 'Bộ đề Giải tích 1 - Chương 1',
            subject_name: 'Giải tích 1',
            created_at: '2026-03-10T09:00:00Z',
          },
        ],
        pagination: {
          has_next: true,
          after: 11,
        },
      })
      .mockResolvedValueOnce({
        contents: [
          {
            session_id: 12,
            title: 'Bộ đề Cấu trúc dữ liệu',
            subject_name: 'Cấu trúc dữ liệu và giải thuật',
            created_at: '2026-03-11T10:00:00Z',
          },
        ],
        pagination: {
          has_next: false,
        },
      })

    render(<ProfileProposedSessions userId={100} />, {
      initialEntries: ['/profile/me?tab=sessions'],
    })

    expect(await screen.findByText('Bộ đề Giải tích 1 - Chương 1')).toBeInTheDocument()
    expect(screen.getByText('Giải tích 1')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Luyện tập ngay' })).toHaveAttribute(
      'href',
      '/student/practice/11'
    )

    expect(practiceService.getUserProposedSessions).toHaveBeenCalledWith(
      100,
      { cursor: undefined, limit: 10 },
      expect.objectContaining({ signal: expect.any(AbortSignal) })
    )

    const loadMoreBtn = screen.getByRole('button', { name: 'Xem thêm' })
    await user.click(loadMoreBtn)

    expect(await screen.findByText('Bộ đề Cấu trúc dữ liệu')).toBeInTheDocument()
    expect(screen.getByText('Bộ đề Giải tích 1 - Chương 1')).toBeInTheDocument()
    expect(practiceService.getUserProposedSessions).toHaveBeenLastCalledWith(
      100,
      { cursor: '11', limit: 10 },
      expect.objectContaining({ signal: expect.any(AbortSignal) })
    )

    const links = screen.getAllByRole('link', { name: 'Luyện tập ngay' })
    expect(links).toHaveLength(2)
    expect(links[1]).toHaveAttribute('href', '/student/practice/12')
    expect(screen.queryByRole('button', { name: 'Xem thêm' })).not.toBeInTheDocument()
  })

  it('renders empty state when user has no proposed sessions', async () => {
    vi.mocked(practiceService.getUserProposedSessions).mockResolvedValue({
      contents: [],
      pagination: { has_next: false },
    })

    render(<ProfileProposedSessions userId={100} />, {
      initialEntries: ['/profile/me?tab=sessions'],
    })

    expect(
      await screen.findByText('Chưa có bộ câu hỏi đề xuất công khai nào.')
    ).toBeInTheDocument()
  })
})

describe('ProfilePage unverified banner & sessions tab', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    useAuthStore.setState({
      user: {
        user_id: 100,
        fullName: 'Nguyễn Văn Minh',
        role: 'STUDENT',
        roles: ['STUDENT'],
      },
      token: 'test-token',
      isAuthenticated: true,
      hasHydrated: true,
    })
    vi.mocked(relationshipService.getRelationshipStats).mockResolvedValue({
      relationship_with_me: {
        friend: false,
        following: false,
        blocked: false,
        friend_request_status: 'NONE',
      },
    })
    vi.mocked(postService.getUserPosts).mockResolvedValue({
      items: [],
      pagination: { has_next: false },
    })
    vi.mocked(gamificationService.getMyBadges).mockResolvedValue([])
    vi.mocked(gamificationService.getUserBadges).mockResolvedValue([])
    vi.mocked(practiceService.getUserProposedSessions).mockResolvedValue({
      contents: [
        {
          session_id: 25,
          title: 'Bộ câu hỏi Đại số tuyến tính',
          subject_name: 'Đại số',
          created_at: '2026-03-15T08:00:00Z',
        },
      ],
      pagination: { has_next: false },
    })
  })

  it('shows unverified email reminder banner when isMe and profile.verified is false and switches to sessions tab', async () => {
    const user = userEvent.setup()
    vi.mocked(userService.getMyProfile).mockResolvedValue({
      user_id: 100,
      full_name: 'Nguyễn Văn Minh',
      role: 'STUDENT',
      verified: false,
    })

    render(
      <Routes>
        <Route path="/profile/:userId" element={<ProfilePage />} />
      </Routes>,
      { initialEntries: ['/profile/me'] }
    )

    expect(await screen.findByText('Email của bạn chưa được xác thực')).toBeInTheDocument()
    expect(
      screen.getByText(
        'Xác thực email trong phần Cài đặt bảo mật để bảo vệ tài khoản tốt hơn.'
      )
    ).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Xác thực ngay' })).toHaveAttribute(
      'href',
      '/settings?tab=security'
    )

    // Switch to proposed sessions tab
    await user.click(screen.getByRole('radio', { name: 'Bộ câu hỏi đề xuất' }))

    await waitFor(() =>
      expect(practiceService.getUserProposedSessions).toHaveBeenCalledWith(
        100,
        { cursor: undefined, limit: 10 },
        expect.objectContaining({ signal: expect.any(AbortSignal) })
      )
    )
    expect(await screen.findByText('Bộ câu hỏi Đại số tuyến tính')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Luyện tập ngay' })).toHaveAttribute(
      'href',
      '/student/practice/25'
    )
  })

  it('hides unverified email reminder when profile.verified is true', async () => {
    vi.mocked(userService.getMyProfile).mockResolvedValue({
      user_id: 100,
      full_name: 'Nguyễn Văn Minh',
      role: 'STUDENT',
      verified: true,
    })

    render(
      <Routes>
        <Route path="/profile/:userId" element={<ProfilePage />} />
      </Routes>,
      { initialEntries: ['/profile/me'] }
    )

    expect(await screen.findByText('Nguyễn Văn Minh')).toBeInTheDocument()
    expect(screen.queryByText('Email của bạn chưa được xác thực')).not.toBeInTheDocument()
  })
})
