import { describe, it, expect, vi, beforeEach } from 'vitest'
import { axe } from 'jest-axe'
import { render, screen, userEvent, waitFor } from '@test-utils'
import MinigamesPage from './MinigamesPage'
import { gamificationService } from '@/services/gamification.service'
import { sessionService } from '@/services/session.service'

vi.mock('@/services/gamification.service', () => ({
  gamificationService: {
    getMyPredictions: vi.fn(),
    getClassesForGame1: vi.fn(),
    getActiveGameSession: vi.fn(),
    predictGame1: vi.fn(),
    predictGame2: vi.fn(),
    predictGame4: vi.fn(),
    submitGame6: vi.fn(),
    getMyErrorReports: vi.fn(),
  },
}))

vi.mock('@/services/session.service', () => ({
  sessionService: {
    getMySubmissions: vi.fn(),
  },
}))

vi.mock('@/services/course.service', () => ({
  courseService: {
    getSubjects: vi
      .fn()
      .mockResolvedValue([{ subject_id: 1, code: 'IT4409', name: 'Công nghệ Web' }]),
  },
}))

const mockedGamification = vi.mocked(gamificationService)
const mockedSession = vi.mocked(sessionService)

function renderPage() {
  return render(<MinigamesPage />, {
    initialEntries: ['/student/gamification/minigames'],
  })
}

describe('MinigamesPage — Game 2 & Game 5', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockedGamification.getActiveGameSession.mockRejectedValue(new Error('No active session'))
    mockedGamification.getClassesForGame1.mockResolvedValue([])
    mockedGamification.getMyPredictions.mockResolvedValue({
      contents: [
        {
          prediction_id: 21,
          game_type: 'GAME_2_APPROVED_QUESTIONS',
          prediction_data: {
            session_id: 42,
            predicted_llm_count: 3,
            predicted_human_count: 5,
          },
          status: 'PENDING',
          created_at: '2026-10-20T03:00:00Z',
        },
      ],
    })
    mockedSession.getMySubmissions.mockResolvedValue({
      contents: [
        {
          session_id: 42,
          title: 'Bộ câu hỏi Chương 3',
          subject_name: 'Công nghệ Web',
        },
      ],
      pagination: { has_next: false },
    })
    mockedGamification.predictGame2.mockResolvedValue({ prediction_id: 99 })
    mockedGamification.getMyErrorReports.mockResolvedValue({
      items: [
        {
          question_id: 501,
          session_id: 88,
          subject_name: 'Công nghệ Web',
          content: 'Câu hỏi về HTTP status code 418 là gì?',
          description: 'Đáp án đúng đang bị đánh nhầm từ B sang C.',
          submitted_at: '2026-10-21T08:30:00Z',
          reviewed: false,
        },
      ],
      has_more: true,
    })
  })

  it('opens Game2Modal, selects a pending session, enters counts, and calls predictGame2', async () => {
    const user = userEvent.setup()
    renderPage()

    await user.click(screen.getByRole('button', { name: /Tham gia: Game 2/i }))

    const sessionInput = await screen.findByRole('combobox', {
      name: /Phiên đề xuất đang chờ duyệt/i,
    })
    await user.click(sessionInput)
    await user.click(await screen.findByRole('option', { name: /Bộ câu hỏi Chương 3 · Công nghệ Web/i }))

    const llmInput = screen.getByLabelText(/Số câu do AI tạo được duyệt/i)
    const humanInput = screen.getByLabelText(/Số câu tự soạn được duyệt/i)
    await user.type(llmInput, '4')
    await user.type(humanInput, '6')

    await user.click(screen.getByRole('button', { name: /Gửi dự đoán/i }))

    await waitFor(() =>
      expect(mockedGamification.predictGame2).toHaveBeenCalledWith({
        session_id: 42,
        predicted_llm_count: 4,
        predicted_human_count: 6,
      })
    )
  })

  it('shows empty pending sessions alert in Game2Modal when user has no pending sessions', async () => {
    const user = userEvent.setup()
    mockedSession.getMySubmissions.mockResolvedValueOnce({
      contents: [],
      pagination: { has_next: false },
    })
    renderPage()

    await user.click(screen.getByRole('button', { name: /Tham gia: Game 2/i }))

    expect(
      await screen.findByText(/Bạn chưa có phiên đề xuất nào đang chờ duyệt để tham gia Game 2/i)
    ).toBeInTheDocument()
  })

  it('formats GAME_2_APPROVED_QUESTIONS in PredictionHistoryList', async () => {
    renderPage()

    expect(await screen.findByText('Game 2 · AI vs Người')).toBeInTheDocument()
    expect(screen.getByText('Dự đoán 3 câu AI · 5 câu tự soạn')).toBeInTheDocument()
  })

  it('renders MyErrorReportsSection and paginates with Next and Prev buttons', async () => {
    const user = userEvent.setup()
    mockedGamification.getMyErrorReports
      .mockResolvedValueOnce({
        items: [
          {
            question_id: 501,
            session_id: 88,
            subject_name: 'Công nghệ Web',
            content: 'Câu hỏi về HTTP status code 418 là gì?',
            description: 'Đáp án đúng đang bị đánh nhầm từ B sang C.',
            submitted_at: '2026-10-21T08:30:00Z',
            reviewed: false,
          },
        ],
        has_more: true,
      })
      .mockResolvedValueOnce({
        items: [
          {
            question_id: 502,
            session_id: 89,
            subject_name: 'Cơ sở dữ liệu',
            content: 'Chỉ mục B-Tree hoạt động như thế nào?',
            description: 'Thiếu điều kiện khóa chính.',
            submitted_at: '2026-10-19T10:00:00Z',
            reviewed: true,
          },
        ],
        has_more: false,
      })

    renderPage()

    await user.click(screen.getByRole('button', { name: /Xem lịch sử/i }))

    expect(await screen.findByText(/Câu hỏi về HTTP status code 418/i)).toBeInTheDocument()
    expect(screen.getByText('Chờ thẩm định')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /Mở phiên luyện tập/i })).toHaveAttribute(
      'href',
      '/student/practice/88'
    )
    expect(mockedGamification.getMyErrorReports).toHaveBeenCalledWith(
      { page: 0 },
      expect.anything()
    )

    await user.click(screen.getByRole('button', { name: /Trang sau/i }))

    expect(await screen.findByText(/Chỉ mục B-Tree hoạt động như thế nào/i)).toBeInTheDocument()
    expect(screen.getByText('Đã thẩm định')).toBeInTheDocument()
    expect(screen.getByText('Trang 2')).toBeInTheDocument()
    expect(mockedGamification.getMyErrorReports).toHaveBeenCalledWith(
      { page: 1 },
      expect.anything()
    )
  })

  it('has zero axe accessibility violations on MinigamesPage across both activity tabs', async () => {
    const user = userEvent.setup()
    const { container } = renderPage()

    expect(await screen.findByText('Dự đoán 3 câu AI · 5 câu tự soạn')).toBeInTheDocument()
    const predictionsAxe = await axe(container)
    expect(predictionsAxe).toHaveNoViolations()

    await user.click(screen.getByRole('tab', { name: /Lịch sử báo lỗi câu hỏi \(Game 5\)/i }))
    expect(await screen.findByText(/Câu hỏi về HTTP status code 418/i)).toBeInTheDocument()
    const reportsAxe = await axe(container)
    expect(reportsAxe).toHaveNoViolations()
  })
})
