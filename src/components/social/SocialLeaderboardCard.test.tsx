import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { axe } from 'jest-axe'
import { render, screen, userEvent, waitFor } from '@test-utils'
import i18n from '@/lib/i18n'
import { gamificationService } from '@/services/gamification.service'
import type { LeaderboardResponse, ProfileResponse } from '@/types'
import { SocialLeaderboardCard } from './SocialLeaderboardCard'

vi.mock('@/services/gamification.service', () => ({
  gamificationService: {
    getLeaderboard: vi.fn(),
  },
}))

const mockStudent: ProfileResponse = {
  user_id: 99,
  email: 'an.nv@sis.hust.edu.vn',
  full_name: 'Nguyễn Văn An',
  student_lecturer_code: '20235631',
  role: 'STUDENT',
}

const sampleResponse: LeaderboardResponse = {
  entries: [
    {
      rank: 1,
      user_id: 11,
      full_name: 'Trần Minh Quân',
      total_points: 2450,
      is_current_user: false,
    },
    {
      rank: 2,
      user_id: 12,
      full_name: 'Lê Thu Hà',
      total_points: 1890,
      is_current_user: false,
    },
    {
      rank: 3,
      user_id: 13,
      full_name: 'Phạm Đức Anh',
      total_points: 1250,
      is_current_user: false,
    },
    {
      rank: 4,
      user_id: 14,
      full_name: 'Người thứ tư bị cắt',
      total_points: 900,
      is_current_user: false,
    },
  ],
  my_rank: {
    rank: 12,
    full_name: 'Nguyễn Văn An',
    total_points: 640,
  },
}

describe('SocialLeaderboardCard', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  afterEach(async () => {
    await i18n.changeLanguage('vi')
  })

  it('renders top 3 podium with profile links, icon view-all link, and my position bar below', async () => {
    vi.mocked(gamificationService.getLeaderboard).mockResolvedValue(sampleResponse)

    const { container } = render(<SocialLeaderboardCard user={mockStudent} />, {
      initialEntries: ['/feed'],
    })

    expect(
      await screen.findByRole('link', { name: /Trần Minh Quân/i })
    ).toHaveAttribute('href', '/profile/11')
    expect(
      screen.getByRole('heading', { name: 'Bảng vinh danh' })
    ).toBeInTheDocument()
    expect(gamificationService.getLeaderboard).toHaveBeenCalledWith(
      { type: 'ALL_TIME', limit: 3 },
      expect.objectContaining({ signal: expect.any(AbortSignal) })
    )

    expect(screen.getByRole('link', { name: 'Xem tất cả' })).toHaveAttribute(
      'href',
      '/student/gamification/leaderboard'
    )
    expect(screen.getByRole('link', { name: /Lê Thu Hà/i })).toHaveAttribute(
      'href',
      '/profile/12'
    )
    expect(screen.getByRole('link', { name: /Phạm Đức Anh/i })).toHaveAttribute(
      'href',
      '/profile/13'
    )
    expect(screen.queryByText('Người thứ tư bị cắt')).not.toBeInTheDocument()

    expect(screen.getByText('2.450')).toBeInTheDocument()
    expect(
      screen.getByRole('link', { name: /Vị trí của tôi: #12 Nguyễn Văn An 640/i })
    ).toHaveAttribute('href', '/student/gamification/leaderboard')

    expect(await axe(container)).toHaveNoViolations()
  })

  it('links current user podium slot to /profile and still renders my rank bar below', async () => {
    vi.mocked(gamificationService.getLeaderboard).mockResolvedValue({
      entries: [
        {
          rank: 1,
          user_id: 99,
          full_name: 'Nguyễn Văn An',
          total_points: 3100,
          is_current_user: true,
        },
        {
          rank: 2,
          user_id: 12,
          full_name: 'Lê Thu Hà',
          total_points: 1890,
          is_current_user: false,
        },
      ],
      my_rank: {
        rank: 1,
        full_name: 'Nguyễn Văn An',
        total_points: 3100,
      },
    })

    render(<SocialLeaderboardCard user={mockStudent} />, {
      initialEntries: ['/feed'],
    })

    const selfLinks = await screen.findAllByRole('link', {
      name: /Nguyễn Văn An/i,
    })
    expect(selfLinks.map((link) => link.getAttribute('href'))).toEqual([
      '/profile',
      '/student/gamification/leaderboard',
    ])
    expect(screen.getAllByText('3.100')).toHaveLength(2)
  })

  it('shows unranked indicator and falls back to profile user when my_rank is 0', async () => {
    vi.mocked(gamificationService.getLeaderboard).mockResolvedValue({
      entries: sampleResponse.entries?.slice(0, 3),
      my_rank: { rank: 0, total_points: 0 },
    })

    render(<SocialLeaderboardCard user={mockStudent} />, {
      initialEntries: ['/feed'],
    })

    expect(
      await screen.findByRole('link', {
        name: /Vị trí của tôi: Chưa xếp hạng Nguyễn Văn An 0/i,
      })
    ).toBeInTheDocument()
    expect(screen.getByText('—')).toBeInTheDocument()
  })

  it('renders loading skeletons while fetching', () => {
    vi.mocked(gamificationService.getLeaderboard).mockReturnValue(
      new Promise(() => {})
    )

    const { container } = render(<SocialLeaderboardCard user={mockStudent} />, {
      initialEntries: ['/feed'],
    })

    expect(container.querySelector('[aria-busy="true"]')).toBeInTheDocument()
  })

  it('renders empty state without my rank bar when entries is empty', async () => {
    vi.mocked(gamificationService.getLeaderboard).mockResolvedValue({
      entries: [],
      my_rank: { rank: 0, total_points: 0 },
    })

    render(<SocialLeaderboardCard user={mockStudent} />, {
      initialEntries: ['/feed'],
    })

    expect(
      await screen.findByText('Chưa có dữ liệu xếp hạng.')
    ).toBeInTheDocument()
    expect(
      screen.queryByRole('link', { name: /Vị trí của tôi/i })
    ).not.toBeInTheDocument()
  })

  it('renders error state and refetches when retry button is clicked', async () => {
    const user = userEvent.setup()
    vi.mocked(gamificationService.getLeaderboard)
      .mockRejectedValueOnce(new Error('Network error'))
      .mockResolvedValueOnce(sampleResponse)

    render(<SocialLeaderboardCard user={mockStudent} />, {
      initialEntries: ['/feed'],
    })

    expect(await screen.findByText('Không thể tải dữ liệu.')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Thử lại' }))

    await waitFor(() => {
      expect(screen.getByText('Trần Minh Quân')).toBeInTheDocument()
    })
    expect(gamificationService.getLeaderboard).toHaveBeenCalledTimes(2)
  })

  it('renders Japanese labels and locale number formatting when language is ja', async () => {
    await i18n.changeLanguage('ja')
    vi.mocked(gamificationService.getLeaderboard).mockResolvedValue(sampleResponse)

    render(<SocialLeaderboardCard user={mockStudent} />, {
      initialEntries: ['/feed'],
    })

    expect(
      await screen.findByRole('link', { name: /自分の順位: #12 Nguyễn Văn An 640/i })
    ).toBeInTheDocument()
    expect(
      screen.getByRole('heading', { name: 'ランキング' })
    ).toBeInTheDocument()
    expect(screen.getByText('2,450')).toBeInTheDocument()
  })
})
