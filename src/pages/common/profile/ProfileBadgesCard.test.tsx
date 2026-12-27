import { beforeEach, describe, expect, it, vi } from 'vitest'
import { axe } from 'jest-axe'
import { createTestQueryClient, render, screen, userEvent, waitFor } from '@test-utils'
import { gamificationService } from '@/services/gamification.service'
import { queryKeys } from '@/lib/query-keys'
import type { BadgeResponseDto, UserBadgeResponseDto } from '@/types'
import { ProfileBadgesCard } from './ProfileBadgesCard'

vi.mock('@/services/gamification.service', () => ({
  gamificationService: {
    getMyBadges: vi.fn(),
    getUserBadges: vi.fn(),
    getAllBadges: vi.fn(),
    getBadgeById: vi.fn(),
  },
}))

const mockMyBadges: UserBadgeResponseDto[] = [
  {
    badge_id: 1,
    name: 'Chiến binh Giải tích',
    description: 'Đạt 10 bài điểm tối đa',
    badge_tier: 'GOLD',
    icon_url: 'https://invalid.local/broken-badge.png',
    earned_at: '2026-03-01T08:00:00Z',
  },
]

const mockAllBadges: BadgeResponseDto[] = [
  {
    badge_id: 1,
    name: 'Chiến binh Giải tích',
    description: 'Đạt 10 bài điểm tối đa',
    badge_tier: 'GOLD',
    icon_url: 'https://invalid.local/broken-badge.png',
    badge_trigger_event: 'APPROVED_QUESTIONS',
    total_earned_users: 42,
    active: true,
  },
  {
    badge_id: 2,
    name: 'Người truyền lửa',
    description: 'Giữ chuỗi điểm danh 30 ngày',
    badge_tier: 'PLATINUM',
    icon_url: 'https://invalid.local/broken-badge-2.png',
    badge_trigger_event: 'STUDY_STREAK',
    total_earned_users: 7,
    active: true,
  },
]

describe('ProfileBadgesCard', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(gamificationService.getMyBadges).mockResolvedValue(mockMyBadges)
    vi.mocked(gamificationService.getAllBadges).mockResolvedValue(mockAllBadges)
    vi.mocked(gamificationService.getBadgeById).mockResolvedValue(mockAllBadges[0])
  })

  it('opens catalog via "View all badges" calling getAllBadges without overwriting getMyBadges cache', async () => {
    const user = userEvent.setup()
    const queryClient = createTestQueryClient()

    const { container } = render(<ProfileBadgesCard />, { queryClient })

    expect(await screen.findByText('Chiến binh Giải tích')).toBeInTheDocument()
    expect(screen.queryByRole('img')).not.toBeInTheDocument()
    expect(queryClient.getQueryData(queryKeys.gamification.myBadges())).toEqual(mockMyBadges)

    const initialAxe = await axe(container)
    expect(initialAxe.violations).toHaveLength(0)

    await user.click(screen.getByRole('button', { name: 'Xem tất cả huy hiệu' }))

    expect(await screen.findByRole('dialog')).toBeInTheDocument()
    await waitFor(() => expect(gamificationService.getAllBadges).toHaveBeenCalledTimes(1))

    expect(await screen.findByText('Người truyền lửa')).toBeInTheDocument()
    expect(screen.queryByRole('img')).not.toBeInTheDocument()
    expect(screen.getByText('42 người đã đạt')).toBeInTheDocument()
    expect(screen.getByText('7 người đã đạt')).toBeInTheDocument()
    expect(screen.getByText('Đã đạt')).toBeInTheDocument()
    expect(screen.getByText('Chưa đạt')).toBeInTheDocument()
    expect(screen.getByText('Vàng')).toBeInTheDocument()
    expect(screen.getByText('Bạch kim')).toBeInTheDocument()

    // Verify getMyBadges cache was not overwritten by catalog fetch
    expect(queryClient.getQueryData(queryKeys.gamification.myBadges())).toEqual(mockMyBadges)
    expect(queryClient.getQueryData(queryKeys.gamification.badges())).toEqual(mockAllBadges)
  })

  it('opens badge detail directly when clicking an earned badge tile and calls getBadgeById', async () => {
    const user = userEvent.setup()
    const queryClient = createTestQueryClient()

    render(<ProfileBadgesCard />, { queryClient })

    const earnedBadgeButton = await screen.findByRole('button', {
      name: /Chiến binh Giải tích/i,
    })
    await user.click(earnedBadgeButton)

    expect(await screen.findByRole('dialog')).toBeInTheDocument()
    await waitFor(() =>
      expect(gamificationService.getBadgeById).toHaveBeenCalledWith(
        1,
        expect.objectContaining({ signal: expect.any(AbortSignal) })
      )
    )

    expect(await screen.findByText('Chi tiết huy hiệu')).toBeInTheDocument()
    expect(screen.queryByRole('img')).not.toBeInTheDocument()
    expect(await screen.findByText('42 người đã đạt')).toBeInTheDocument()
    expect(screen.getByText('Vàng')).toBeInTheDocument()
    expect(screen.getByText('APPROVED_QUESTIONS')).toBeInTheDocument()
    expect(screen.getByText('Đã đạt')).toBeInTheDocument()

    // Navigate back to catalog list
    await user.click(screen.getByRole('button', { name: 'Quay lại danh sách' }))
    expect(await screen.findByText('Tất cả huy hiệu hệ thống')).toBeInTheDocument()
    expect(await screen.findByText('Người truyền lửa')).toBeInTheDocument()
  })
})
