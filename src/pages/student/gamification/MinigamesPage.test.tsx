import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, userEvent, fireEvent, waitFor } from '@test-utils'
import MinigamesPage from './MinigamesPage'
import { gamificationService } from '@/services/gamification.service'

vi.mock('@/services/gamification.service', () => ({
  gamificationService: {
    getMyPredictions: vi.fn(),
    getClassesForGame1: vi.fn(),
    getActiveGameSession: vi.fn(),
    predictGame1: vi.fn(),
    predictGame4: vi.fn(),
    submitGame6: vi.fn(),
  },
}))

vi.mock('@/services/course.service', () => ({
  courseService: {
    getSubjects: vi
      .fn()
      .mockResolvedValue([{ subject_id: 1, code: 'IT4409', name: 'Công nghệ Web' }]),
  },
}))

const mockedService = vi.mocked(gamificationService)

function renderPage() {
  return render(<MinigamesPage />, {
    initialEntries: ['/student/gamification/minigames'],
  })
}

describe('MinigamesPage', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockedService.getMyPredictions.mockResolvedValue({
      contents: [
        {
          prediction_id: 11,
          game_type: 'GAME_1_PARTICIPANTS',
          prediction_data: { predicted_count: 25, course_class_id: 3 },
          status: 'RESOLVED',
          is_correct: true,
          created_at: '2026-10-20T03:00:00Z',
        },
      ],
    })
    mockedService.getClassesForGame1.mockResolvedValue([
      {
        course_class_id: 3,
        class_code: '154321',
        subject_name: 'Công nghệ Web',
        lecturer_name: 'TS. B',
      },
    ])
  })

  it('shows the Game 6 locked state when no session is active, plus prediction history', async () => {
    mockedService.getActiveGameSession.mockRejectedValue(new Error('No active session'))
    renderPage()

    expect(
      screen.getByRole('heading', { level: 1, name: /Đấu trường Minigame Dự đoán/i })
    ).toBeInTheDocument()
    expect(await screen.findByText(/Thử thách chỉ mở vào Thứ Bảy/i)).toBeInTheDocument()
    expect(screen.getByText('Đã khóa')).toBeInTheDocument()
    expect(await screen.findByText('Dự đoán 25 sinh viên nộp bài')).toBeInTheDocument()
    expect(screen.getAllByText('Chính xác').length).toBeGreaterThanOrEqual(2)
  })

  it('renders Game 5 card linking to practice, standardized Game 2 title, and omits Game 3', async () => {
    mockedService.getActiveGameSession.mockRejectedValue(new Error('No active session'))
    renderPage()

    expect(
      screen.getByRole('heading', { level: 3, name: 'Game 2: Dự đoán AI vs Tự soạn' })
    ).toBeInTheDocument()
    expect(
      screen.getByRole('heading', { level: 3, name: 'Game 5: Săn lỗi câu hỏi' })
    ).toBeInTheDocument()
    expect(
      screen.getByRole('link', { name: /Luyện tập & Báo lỗi: Game 5: Săn lỗi câu hỏi/i })
    ).toHaveAttribute('href', '/student/practice')
    expect(screen.queryByText(/Game 3/i)).not.toBeInTheDocument()
    expect(await screen.findByText('Tổng dự đoán')).toBeInTheDocument()
  })

  it('requires at least one selection before submitting Game 6', async () => {
    const user = userEvent.setup()
    mockedService.getActiveGameSession.mockResolvedValue({
      session_id: 9,
      questions: [
        {
          question_id: 101,
          content: 'HTTP là giao thức tầng nào?',
          options: [{ key: 'A', text: 'Ứng dụng' }],
        },
        { question_id: 102, content: 'CSS viết tắt của gì?' },
      ],
    })
    mockedService.submitGame6.mockResolvedValue({ prediction_id: 12 })
    renderPage()

    await user.click(await screen.findByRole('button', { name: /Gửi dự đoán/i }))
    expect(await screen.findByRole('alert')).toHaveTextContent(/Hãy chọn ít nhất một câu hỏi/i)

    await user.click(screen.getByRole('checkbox', { name: /Câu 2: Câu này do AI tạo/i }))
    await user.click(screen.getByRole('button', { name: /Gửi dự đoán/i }))

    await waitFor(() =>
      expect(mockedService.submitGame6).toHaveBeenCalledWith({
        minigame_session_id: 9,
        selected_llm_question_ids: [102],
      })
    )
  })

  it('opens the Game 1 modal and validates required fields', async () => {
    const user = userEvent.setup()
    mockedService.getActiveGameSession.mockRejectedValue(new Error('No active session'))
    renderPage()

    await user.click(screen.getByRole('button', { name: /Tham gia: Game 1/i }))
    const form = await screen.findByRole('form', { name: /Game 1/i })
    expect(form).toBeInTheDocument()

    fireEvent.submit(form)
    expect(await screen.findByText('Vui lòng chọn lớp học phần.')).toBeInTheDocument()
    expect(screen.getByText('Số dự đoán phải là số nguyên không âm.')).toBeInTheDocument()
    expect(mockedService.predictGame1).not.toHaveBeenCalled()
  })

  it('auto-opens Game 1 modal when navigated with ?game=game1', async () => {
    mockedService.getActiveGameSession.mockRejectedValue(new Error('No active session'))
    render(<MinigamesPage />, {
      initialEntries: ['/student/gamification/minigames?game=game1'],
    })

    expect(await screen.findByRole('form', { name: /Game 1/i })).toBeInTheDocument()
  })
})
