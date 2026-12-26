import { beforeEach, describe, expect, it, vi } from 'vitest'
import { axe } from 'jest-axe'
import { render, screen, userEvent, waitFor } from '@test-utils'
import { PracticeQuestion } from './PracticeQuestion'
import { ReportQuestionModal } from './ReportQuestionModal'
import { practiceService } from '@/services/practice.service'
import { toast } from '@/lib/toast'
import i18n from '@/lib/i18n'
import type { PracticeQuestionDto } from '@/types'

vi.mock('@/lib/toast', () => ({ toast: { success: vi.fn(), error: vi.fn() } }))

const sampleQuestion: PracticeQuestionDto = {
  question_id: 42,
  content: 'Độ phức tạp thời gian của thuật toán tìm kiếm nhị phân là bao nhiêu?',
  options: [
    { key: 'A', text: 'O(1)' },
    { key: 'B', text: 'O(log n)' },
    { key: 'C', text: 'O(n)' },
    { key: 'D', text: 'O(n log n)' },
  ],
}

describe('ReportQuestionModal & PracticeQuestion error report flow', () => {
  beforeEach(async () => {
    vi.clearAllMocks()
    vi.restoreAllMocks()
    await i18n.changeLanguage('vi')
  })

  it('shows the standalone report error button before any answer is selected or submitted', async () => {
    const user = userEvent.setup()
    render(
      <PracticeQuestion
        question={sampleQuestion}
        sessionId={10}
        onNext={vi.fn()}
      />,
      { initialEntries: ['/student/practice/10'] }
    )

    const reportButton = screen.getByRole('button', { name: 'Báo lỗi câu hỏi' })
    expect(reportButton).toBeInTheDocument()
    expect(reportButton).toBeEnabled()

    await user.click(reportButton)

    expect(await screen.findByRole('dialog', { name: 'Báo lỗi câu hỏi' })).toBeInTheDocument()
    expect(
      screen.getByText(
        'Mô tả lỗi sai ở đề bài, đáp án hoặc lời giải để giảng viên kiểm tra và cập nhật.'
      )
    ).toBeInTheDocument()
  })

  it('blocks submission under 5 characters via Zod validation without calling API', async () => {
    const user = userEvent.setup()
    const reportSpy = vi.spyOn(practiceService, 'reportQuestion').mockResolvedValue(undefined)

    render(
      <PracticeQuestion
        question={sampleQuestion}
        sessionId={10}
        onNext={vi.fn()}
      />,
      { initialEntries: ['/student/practice/10'] }
    )

    await user.click(screen.getByRole('button', { name: 'Báo lỗi câu hỏi' }))

    const textarea = await screen.findByLabelText(/Mô tả chi tiết lỗi/i)
    await user.type(textarea, 'abc')
    await user.click(screen.getByRole('button', { name: 'Gửi báo lỗi' }))

    expect(await screen.findByText('Vui lòng mô tả ít nhất 5 ký tự.')).toBeInTheDocument()
    expect(reportSpy).not.toHaveBeenCalled()
    expect(toast.success).not.toHaveBeenCalled()
  })

  it('submits valid report description to practiceService.reportQuestion and shows success toast', async () => {
    const user = userEvent.setup()
    const reportSpy = vi.spyOn(practiceService, 'reportQuestion').mockResolvedValueOnce(undefined)

    render(
      <PracticeQuestion
        question={sampleQuestion}
        sessionId={10}
        onNext={vi.fn()}
      />,
      { initialEntries: ['/student/practice/10'] }
    )

    await user.click(screen.getByRole('button', { name: 'Báo lỗi câu hỏi' }))

    const textarea = await screen.findByLabelText(/Mô tả chi tiết lỗi/i)
    await user.type(textarea, '  Đáp án B và C bị trùng nội dung cần sửa lại.  ')
    await user.click(screen.getByRole('button', { name: 'Gửi báo lỗi' }))

    await waitFor(() => {
      expect(reportSpy).toHaveBeenCalledTimes(1)
      expect(reportSpy).toHaveBeenCalledWith(42, {
        description: 'Đáp án B và C bị trùng nội dung cần sửa lại.',
      })
      expect(toast.success).toHaveBeenCalledWith(
        'Đã gửi báo lỗi câu hỏi. Cảm ơn đóng góp của bạn!'
      )
    })

    await waitFor(() => {
      expect(screen.queryByRole('dialog', { name: 'Báo lỗi câu hỏi' })).not.toBeInTheDocument()
    })
  })

  it('displays API error on the description field when submission fails', async () => {
    const user = userEvent.setup()
    vi.spyOn(practiceService, 'reportQuestion').mockRejectedValueOnce(new Error('Server lỗi'))
    const onClose = vi.fn()

    render(<ReportQuestionModal questionId={42} opened onClose={onClose} />)

    const textarea = await screen.findByLabelText(/Mô tả chi tiết lỗi/i)
    await user.type(textarea, 'Đáp án đúng đang bị đánh dấu nhầm.')
    await user.click(screen.getByRole('button', { name: 'Gửi báo lỗi' }))

    expect(await screen.findByText('Server lỗi')).toBeInTheDocument()
    expect(onClose).not.toHaveBeenCalled()
    expect(toast.success).not.toHaveBeenCalled()
  })

  it('has no accessibility violations for PracticeQuestion and open ReportQuestionModal', async () => {
    const { container } = render(
      <PracticeQuestion
        question={sampleQuestion}
        sessionId={10}
        onNext={vi.fn()}
      />,
      { initialEntries: ['/student/practice/10'] }
    )

    expect(await axe(container)).toHaveNoViolations()

    const { container: modalContainer } = render(
      <ReportQuestionModal questionId={42} opened onClose={vi.fn()} />
    )

    const dialog = await screen.findByRole('dialog', { name: 'Báo lỗi câu hỏi' })
    expect(await axe(modalContainer)).toHaveNoViolations()
    expect(await axe(dialog)).toHaveNoViolations()
  })
})
