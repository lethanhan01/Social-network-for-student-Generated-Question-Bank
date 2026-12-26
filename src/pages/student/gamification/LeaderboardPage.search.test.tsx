import { describe, it, expect, vi, beforeEach } from 'vitest'
import { axe } from 'jest-axe'
import { render, screen, userEvent, waitFor } from '@test-utils'
import LeaderboardPage from './LeaderboardPage'
import { gamificationService } from '@/services/gamification.service'

vi.mock('@/services/gamification.service', () => ({
  gamificationService: {
    getCheckInStatus: vi.fn(),
    checkInDaily: vi.fn(),
    getLeaderboard: vi.fn(),
    searchLeaderboard: vi.fn(),
  },
}))

vi.mock('@/services/course.service', () => ({
  courseService: {
    getSubjects: vi.fn().mockResolvedValue([
      { subject_id: 10, code: 'IT4409', name: 'Công nghệ Web' },
      { subject_id: 20, code: 'IT3090', name: 'Cơ sở dữ liệu' },
    ]),
  },
}))

const mockedService = vi.mocked(gamificationService)

function renderPage(initialEntry = '/student/gamification/leaderboard') {
  return render(<LeaderboardPage />, { initialEntries: [initialEntry] })
}

describe('LeaderboardPage — Search & Cursor Pagination', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockedService.getCheckInStatus.mockResolvedValue({
      current_streak: 4,
      has_checked_in_today: true,
    })
    mockedService.getLeaderboard.mockResolvedValue({
      entries: [
        {
          rank: 1,
          user_id: 1,
          full_name: 'Nguyễn Văn A',
          user_code: '20230001',
          total_points: 980,
        },
      ],
      my_rank: { rank: 1, total_points: 980, top_percent: 1, total_participants: 50 },
    })
  })

  it('searches leaderboard by query and subject_id, loads more with after cursor, and clears back to leaderboard', async () => {
    const user = userEvent.setup()
    mockedService.searchLeaderboard
      .mockResolvedValueOnce({
        entries: [
          {
            rank: 5,
            user_id: 101,
            full_name: 'Trần Minh Khôi',
            user_code: '20235001',
            total_points: 620,
          },
        ],
        after: 'cursor-page-2',
      })
      .mockResolvedValueOnce({
        entries: [
          {
            rank: 12,
            user_id: 102,
            full_name: 'Trần Minh Khải',
            user_code: '20235002',
            total_points: 510,
          },
        ],
        after: undefined,
      })

    renderPage()
    expect(await screen.findByText('Nguyễn Văn A')).toBeInTheDocument()

    const subjectSelect = screen.getByRole('combobox', { name: /Lọc theo môn học/i })
    await user.click(subjectSelect)
    await user.click(await screen.findByRole('option', { name: /IT4409 · Công nghệ Web/i }))

    const searchInput = screen.getByLabelText(/Tìm sinh viên theo tên hoặc MSSV/i)
    await user.type(searchInput, 'Minh')

    await waitFor(() =>
      expect(mockedService.searchLeaderboard).toHaveBeenCalledWith(
        expect.objectContaining({
          q: 'Minh',
          period: 'WEEKLY',
          subject_id: 10,
        }),
        expect.anything()
      )
    )

    expect(await screen.findByText('Trần Minh Khôi')).toBeInTheDocument()
    expect(screen.getByText('Kết quả tìm kiếm cho "Minh"')).toBeInTheDocument()

    const loadMoreBtn = screen.getByRole('button', { name: /Tải thêm kết quả/i })
    await user.click(loadMoreBtn)

    await waitFor(() =>
      expect(mockedService.searchLeaderboard).toHaveBeenCalledWith(
        expect.objectContaining({
          q: 'Minh',
          period: 'WEEKLY',
          subject_id: 10,
          after: 'cursor-page-2',
        }),
        expect.anything()
      )
    )

    expect(await screen.findByText('Trần Minh Khải')).toBeInTheDocument()
    expect(screen.getByText('Trần Minh Khôi')).toBeInTheDocument()

    const clearBtn = screen.getByRole('button', { name: /Đóng/i })
    await user.click(clearBtn)

    expect(await screen.findByText('Nguyễn Văn A')).toBeInTheDocument()
    expect(screen.queryByText('Kết quả tìm kiếm cho "Minh"')).not.toBeInTheDocument()
  })

  it('has zero axe accessibility violations with search bar rendered', async () => {
    const { container } = renderPage()
    expect(await screen.findByText('Nguyễn Văn A')).toBeInTheDocument()

    const results = await axe(container)
    expect(results).toHaveNoViolations()
  })
})
