import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen, userEvent } from '@test-utils'
import { practiceService } from '@/services/practice.service'
import i18n from '@/lib/i18n'
import { PracticeQuestion } from './PracticeQuestion'

describe('Practice answer flow', () => {
  beforeEach(async () => {
    vi.restoreAllMocks()
    await i18n.changeLanguage('vi')
  })

  it('keeps the answer retryable when the server fails instead of inventing a result', async () => {
    const answer = vi.spyOn(practiceService, 'answerQuestion').mockRejectedValue(new Error('Offline'))
    const user = userEvent.setup()
    render(
      <PracticeQuestion
        sessionId={9}
        onNext={vi.fn()}
        question={{
          question_id: 12,
          content: 'Question',
          updated_at: '2026-01-01',
          options: [{ key: 'A', text: 'First' }],
        }}
      />,
      { initialEntries: ['/student/practice/9'] }
    )
    await user.click(screen.getByRole('checkbox', { name: /A\. First/ }))
    await user.click(screen.getByRole('button', { name: 'Kiểm tra đáp án' }))
    expect(await screen.findByRole('alert')).toBeInTheDocument()
    expect(screen.queryByText('Chưa chính xác')).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Kiểm tra đáp án' })).toBeEnabled()
    expect(answer).toHaveBeenCalledWith(12, {
      selected_options: ['A'],
      question_updated_at: '2026-01-01',
    })
  })

  it('shows the server explanation and enables rating only after a successful answer', async () => {
    vi.spyOn(practiceService, 'answerQuestion').mockResolvedValue({
      is_correct: true,
      correct_answer: 'B',
      explanation: 'Server explanation',
    })
    const user = userEvent.setup()
    render(
      <PracticeQuestion
        sessionId={9}
        onNext={vi.fn()}
        question={{
          question_id: 12,
          content: 'Question',
          options: [{ key: 'B', text: 'Second' }],
        }}
      />,
      { initialEntries: ['/student/practice/9'] }
    )
    expect(screen.queryByRole('button', { name: 'Đánh giá / Báo lỗi' })).not.toBeInTheDocument()
    await user.click(screen.getByRole('checkbox', { name: /B\. Second/ }))
    await user.click(screen.getByRole('button', { name: 'Kiểm tra đáp án' }))
    expect(await screen.findByText('Server explanation')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Đánh giá / Báo lỗi' })).toBeEnabled()
  })

  it('starts fresh even when the question was previously answered on server, and falls back to hidden_fields if re-submit fails', async () => {
    vi.spyOn(practiceService, 'answerQuestion').mockRejectedValue(new Error('Already answered'))
    const user = userEvent.setup()
    render(
      <PracticeQuestion
        sessionId={9}
        onNext={vi.fn()}
        question={{
          question_id: 15,
          content: 'Already answered question',
          options: [
            { key: 'A', text: 'First' },
            { key: 'B', text: 'Second' },
          ],
          my_interaction: { answered: true },
          hidden_fields: {
            correct_answer: 'A',
            explanation: 'Existing explanation',
            selected_options: [{ key: 'A' }],
            was_correct: true,
          } as never,
        }}
      />,
      { initialEntries: ['/student/practice/9'] }
    )
    expect(screen.queryByText('Existing explanation')).not.toBeInTheDocument()
    expect(screen.getByRole('checkbox', { name: /A\. First/ })).not.toBeChecked()
    expect(screen.getByRole('button', { name: 'Kiểm tra đáp án' })).toBeDisabled()

    await user.click(screen.getByRole('checkbox', { name: /B\. Second/ }))
    await user.click(screen.getByRole('button', { name: 'Kiểm tra đáp án' }))
    expect(await screen.findByText('Chưa chính xác')).toBeInTheDocument()
    expect(screen.getByText('Existing explanation')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Tiếp tục' })).toBeInTheDocument()
  })

  it('renders existing answer result read-only in history mode', async () => {
    render(
      <PracticeQuestion
        sessionId={9}
        onNext={vi.fn()}
        mode="history"
        question={{
          question_id: 15,
          content: 'Already answered question',
          options: [
            { key: 'A', text: 'First' },
            { key: 'B', text: 'Second' },
          ],
          my_interaction: { answered: true },
          hidden_fields: {
            correct_answer: 'A',
            explanation: 'Existing explanation',
            selected_options: [{ key: 'A' }],
            was_correct: true,
          } as never,
        }}
      />,
      { initialEntries: ['/student/practice/9'] }
    )
    expect(await screen.findByText('Existing explanation')).toBeInTheDocument()
    expect(screen.getByRole('checkbox', { name: /A\. First/ })).toBeChecked()
    expect(screen.getByRole('checkbox', { name: /A\. First/ })).toBeDisabled()
    expect(screen.queryByRole('button', { name: 'Kiểm tra đáp án' })).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Tiếp tục' })).toBeInTheDocument()
  })
})
