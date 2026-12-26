import { beforeEach, describe, expect, it, vi } from 'vitest'
import { AxiosError, type AxiosResponse } from 'axios'
import { axe } from 'jest-axe'
import { render, screen, userEvent, waitFor, within } from '@test-utils'
import { reviewService } from '@/services/review.service'
import { toast } from '@/lib/toast'
import i18n from '@/lib/i18n'
import type { DuplicateMatchResponse, LiveSessionQuestionReviewDto } from '@/types/review.types'
import { ReviewQuestionCard } from './ReviewQuestionCard'
import { DuplicateMatchesModal } from './DuplicateMatchesModal'
import { ReviewSessionPanel } from './ReviewSessionPanel'

vi.mock('@/lib/toast', () => ({
  toast: {
    success: vi.fn(),
    error: vi.fn(),
  },
}))

const sampleQuestion: LiveSessionQuestionReviewDto = {
  question_id: 501,
  content: 'Hook nào trong React Query dùng để đọc dữ liệu từ máy chủ?',
  options: [
    { key: 'A', text: 'useQuery', is_correct: true },
    { key: 'B', text: 'useState', is_correct: false },
  ],
  correct_answer: 'A',
  explanation: 'useQuery quản lý truy vấn và cache dữ liệu server.',
  status: 'PENDING',
}

const sampleMatches: DuplicateMatchResponse[] = [
  {
    question_id: 10901,
    content: 'Hook nào được dùng để fetch server state trong TanStack Query?',
    options: [
      { key: 'A', text: 'useQuery', is_correct: true },
      { key: 'B', text: 'useMemo', is_correct: false },
    ],
    explanation: 'useQuery là hook chuẩn để tải dữ liệu.',
    withdrawn: false,
    review_requested: false,
  },
  {
    question_id: 10902,
    content: 'Câu hỏi đã bị rút khỏi ngân hàng trước đó',
    options: [
      { key: 'A', text: 'Đáp án A', is_correct: true },
      { key: 'B', text: 'Đáp án B', is_correct: false },
    ],
    withdrawn: true,
    review_requested: false,
  },
  {
    question_id: 10903,
    content: 'Câu hỏi đang chờ rà soát lại kiến thức',
    options: [
      { key: 'A', text: 'Phương án 1', is_correct: false },
      { key: 'B', text: 'Phương án 2', is_correct: true },
    ],
    withdrawn: false,
    review_requested: true,
  },
]

describe('ReviewQuestionCard duplicate actions', () => {
  beforeEach(async () => {
    vi.restoreAllMocks()
    await i18n.changeLanguage('vi')
  })

  it('renders retry duplicate check button for pending question even when warnings is empty and triggers onRetryDuplicate', async () => {
    const user = userEvent.setup()
    const onRetryDuplicate = vi.fn()

    render(
      <ReviewQuestionCard
        question={sampleQuestion}
        index={0}
        warnings={[]}
        selected={false}
        isResolved={false}
        approving={false}
        onToggleSelect={vi.fn()}
        onEdit={vi.fn()}
        onApprove={vi.fn()}
        onReject={vi.fn()}
        onRetryDuplicate={onRetryDuplicate}
      />
    )

    const retryButton = screen.getByRole('button', { name: 'Kiểm tra lại trùng' })
    expect(retryButton).toBeInTheDocument()
    expect(
      screen.queryByRole('button', { name: 'Xem câu trùng & xử lý xung đột' })
    ).not.toBeInTheDocument()

    await user.click(retryButton)
    expect(onRetryDuplicate).toHaveBeenCalledWith(501)
  })

  it('renders inspect duplicates button in footer when warnings is empty and hasRetriedDuplicate is true', async () => {
    const user = userEvent.setup()
    const onInspectDuplicates = vi.fn()

    render(
      <ReviewQuestionCard
        question={sampleQuestion}
        index={0}
        warnings={[]}
        selected={false}
        isResolved={false}
        approving={false}
        hasRetriedDuplicate
        onToggleSelect={vi.fn()}
        onEdit={vi.fn()}
        onApprove={vi.fn()}
        onReject={vi.fn()}
        onInspectDuplicates={onInspectDuplicates}
      />
    )

    const inspectButton = screen.getByRole('button', { name: 'Xem câu trùng & xử lý xung đột' })
    await user.click(inspectButton)
    expect(onInspectDuplicates).toHaveBeenCalledWith(sampleQuestion)
  })

  it('renders inspect duplicates button inside warnings alert when warnings exist', async () => {
    const user = userEvent.setup()
    const onInspectDuplicates = vi.fn()

    render(
      <ReviewQuestionCard
        question={sampleQuestion}
        index={0}
        warnings={[
          {
            question_index: 0,
            similar_question_id: 10901,
            similarity_score: 0.91,
            tier: 'TRIGRAM',
            matched_snipet: 'useQuery',
          },
        ]}
        selected={false}
        isResolved={false}
        approving={false}
        hasRetriedDuplicate
        onToggleSelect={vi.fn()}
        onEdit={vi.fn()}
        onApprove={vi.fn()}
        onReject={vi.fn()}
        onInspectDuplicates={onInspectDuplicates}
      />
    )

    const noteRegion = screen.getByRole('note')
    const inspectButtons = screen.getAllByRole('button', {
      name: 'Xem câu trùng & xử lý xung đột',
    })
    expect(inspectButtons).toHaveLength(1)
    expect(within(noteRegion).getByRole('button', { name: 'Xem câu trùng & xử lý xung đột' })).toBeInTheDocument()

    await user.click(inspectButtons[0])
    expect(onInspectDuplicates).toHaveBeenCalledWith(sampleQuestion)
  })
})

describe('DuplicateMatchesModal', () => {
  beforeEach(async () => {
    vi.restoreAllMocks()
    vi.mocked(toast.success).mockClear()
    vi.mocked(toast.error).mockClear()
    await i18n.changeLanguage('vi')
  })

  it('loads duplicate matches, highlights correct options, and locks withdrawn or review_requested items', async () => {
    const getMatchesSpy = vi
      .spyOn(reviewService, 'getDuplicateMatches')
      .mockResolvedValueOnce(sampleMatches)

    render(<DuplicateMatchesModal sessionId={700} question={sampleQuestion} onClose={vi.fn()} />)

    await waitFor(() => {
      expect(getMatchesSpy).toHaveBeenCalledWith(700, 501, expect.objectContaining({ signal: expect.any(AbortSignal) }))
    })

    const dialog = await screen.findByRole('dialog')
    expect(within(dialog).getByText(sampleQuestion.content!)).toBeInTheDocument()
    expect(within(dialog).getByText('Các câu tương đồng trong ngân hàng (3)')).toBeInTheDocument()
    expect(within(dialog).getByText('#10901')).toBeInTheDocument()
    expect(within(dialog).getByText('#10902')).toBeInTheDocument()
    expect(within(dialog).getByText('#10903')).toBeInTheDocument()
    expect(
      within(dialog).getByText(/useQuery là hook chuẩn để tải dữ liệu\./)
    ).toBeInTheDocument()

    // Correct option highlight
    const correctOption = within(dialog).getByText('useQuery').closest('[data-correct]')
    expect(correctOption).toHaveAttribute('data-correct', 'true')

    // Withdrawn & review_requested badges displayed, only 1 unresolved item can be resolved
    expect(within(dialog).getByText('Đã rút khỏi ngân hàng')).toBeInTheDocument()
    expect(within(dialog).getByText('Đã yêu cầu rà soát')).toBeInTheDocument()
    expect(
      within(dialog).getAllByRole('button', { name: 'Xử lý xung đột câu này' })
    ).toHaveLength(1)
  })

  it('validates reason length >= 5 chars and submits resolveBankConflict with action and reason', async () => {
    const user = userEvent.setup()
    vi.spyOn(reviewService, 'getDuplicateMatches').mockResolvedValue([sampleMatches[0]])
    const resolveSpy = vi
      .spyOn(reviewService, 'resolveBankConflict')
      .mockResolvedValueOnce(undefined)

    render(<DuplicateMatchesModal sessionId={700} question={sampleQuestion} onClose={vi.fn()} />)

    const dialog = await screen.findByRole('dialog')
    await user.click(
      await within(dialog).findByRole('button', { name: 'Xử lý xung đột câu này' })
    )

    // Short reason fails validation
    const reasonField = within(dialog).getByRole('textbox', { name: /Lý do xử lý/i })
    await user.type(reasonField, 'abc')
    await user.click(within(dialog).getByRole('button', { name: 'Xác nhận xử lý' }))

    expect(
      await within(dialog).findByText('Vui lòng nhập lý do từ 5 đến 500 ký tự.')
    ).toBeInTheDocument()
    expect(resolveSpy).not.toHaveBeenCalled()

    // Switch action to REQUEST_REVIEW and provide valid reason
    await user.click(within(dialog).getByText('Yêu cầu rà soát lại'))
    await user.clear(reasonField)
    await user.type(reasonField, '  Đáp án của câu cũ trong kho bị mâu thuẫn kiến thức  ')
    await user.click(within(dialog).getByRole('button', { name: 'Xác nhận xử lý' }))

    await waitFor(() => {
      expect(resolveSpy).toHaveBeenCalledWith(700, 501, 10901, {
        action: 'REQUEST_REVIEW',
        reason: 'Đáp án của câu cũ trong kho bị mâu thuẫn kiến thức',
      })
    })
    expect(toast.success).toHaveBeenCalledWith('Đã xử lý xung đột ngân hàng thành công.')
    await waitFor(() => {
      expect(
        within(dialog).queryByRole('button', { name: 'Xác nhận xử lý' })
      ).not.toBeInTheDocument()
    })
  })

  it('handles 409/410 conflict error gracefully by showing error toast and invalidating duplicateMatches', async () => {
    const user = userEvent.setup()
    const getMatchesSpy = vi
      .spyOn(reviewService, 'getDuplicateMatches')
      .mockResolvedValueOnce([sampleMatches[0]])
      .mockResolvedValueOnce([{ ...sampleMatches[0], withdrawn: true }])
    const conflictResponse = {
      status: 409,
      statusText: 'Conflict',
      headers: {},
      config: {} as AxiosResponse['config'],
      data: { message: 'Câu hỏi trong kho đã được rút bởi giảng viên khác.' },
    } as AxiosResponse
    vi.spyOn(reviewService, 'resolveBankConflict').mockRejectedValueOnce(
      new AxiosError('Conflict', 'ERR_BAD_REQUEST', undefined, undefined, conflictResponse)
    )

    render(<DuplicateMatchesModal sessionId={700} question={sampleQuestion} onClose={vi.fn()} />)

    const dialog = await screen.findByRole('dialog')
    await user.click(
      await within(dialog).findByRole('button', { name: 'Xử lý xung đột câu này' })
    )

    const reasonField = within(dialog).getByRole('textbox', { name: /Lý do xử lý/i })
    await user.type(reasonField, 'Câu cũ bị trùng và sai đáp án')
    await user.click(within(dialog).getByRole('button', { name: 'Xác nhận xử lý' }))

    await waitFor(() => {
      expect(toast.error).toHaveBeenCalledWith(
        'Câu hỏi trong kho đã được rút bởi giảng viên khác.'
      )
    })

    await waitFor(() => {
      expect(getMatchesSpy).toHaveBeenCalledTimes(2)
    })
    expect(await within(dialog).findByText('Đã rút khỏi ngân hàng')).toBeInTheDocument()
  })

  it('handles 410 gone error gracefully with fallback error toast and invalidates duplicateMatches', async () => {
    const user = userEvent.setup()
    const getMatchesSpy = vi
      .spyOn(reviewService, 'getDuplicateMatches')
      .mockResolvedValueOnce([sampleMatches[0]])
      .mockResolvedValueOnce([])
    const goneResponse = {
      status: 410,
      statusText: 'Gone',
      headers: {},
      config: {} as AxiosResponse['config'],
      data: {},
    } as AxiosResponse
    vi.spyOn(reviewService, 'resolveBankConflict').mockRejectedValueOnce(
      new AxiosError('Gone', 'ERR_BAD_REQUEST', undefined, undefined, goneResponse)
    )

    render(<DuplicateMatchesModal sessionId={700} question={sampleQuestion} onClose={vi.fn()} />)

    const dialog = await screen.findByRole('dialog')
    await user.click(
      await within(dialog).findByRole('button', { name: 'Xử lý xung đột câu này' })
    )

    const reasonField = within(dialog).getByRole('textbox', { name: /Lý do xử lý/i })
    await user.type(reasonField, 'Câu cũ không còn tồn tại trong kho')
    await user.click(within(dialog).getByRole('button', { name: 'Xác nhận xử lý' }))

    await waitFor(() => {
      expect(toast.error).toHaveBeenCalledWith('Không thể xử lý xung đột ngân hàng.')
    })

    await waitFor(() => {
      expect(getMatchesSpy).toHaveBeenCalledTimes(2)
    })
    expect(
      await within(dialog).findByText('Không tìm thấy câu hỏi trùng khớp nào trong ngân hàng.')
    ).toBeInTheDocument()
  })

  it('has no accessibility violations', async () => {
    const user = userEvent.setup()
    vi.spyOn(reviewService, 'getDuplicateMatches').mockResolvedValueOnce(sampleMatches)

    const { container } = render(
      <DuplicateMatchesModal sessionId={700} question={sampleQuestion} onClose={vi.fn()} />
    )

    const dialog = await screen.findByRole('dialog')
    await within(dialog).findByText('#10901')
    expect(await axe(container)).toHaveNoViolations()

    await user.click(within(dialog).getByRole('button', { name: 'Xử lý xung đột câu này' }))
    await within(dialog).findByRole('button', { name: 'Xác nhận xử lý' })
    expect(await axe(container)).toHaveNoViolations()
  })
})

describe('ReviewSessionPanel duplicate retry & inspect flow', () => {
  beforeEach(async () => {
    vi.restoreAllMocks()
    vi.mocked(toast.success).mockClear()
    vi.mocked(toast.error).mockClear()
    await i18n.changeLanguage('vi')
  })

  it('retries duplicate check for a pending question without warnings and opens DuplicateMatchesModal', async () => {
    const user = userEvent.setup()
    vi.spyOn(reviewService, 'getSessionDetailForReview').mockResolvedValue({
      session_status: 'REVIEWING',
      duplicate_warnings: [],
      items: [sampleQuestion],
    })
    const retrySpy = vi.spyOn(reviewService, 'retryDuplicateCheck').mockResolvedValueOnce(undefined)
    const matchesSpy = vi
      .spyOn(reviewService, 'getDuplicateMatches')
      .mockResolvedValueOnce([sampleMatches[0]])

    render(<ReviewSessionPanel sessionId={700} onBack={vi.fn()} onCompleted={vi.fn()} />)

    const retryButton = await screen.findByRole('button', { name: 'Kiểm tra lại trùng' })
    await user.click(retryButton)

    await waitFor(() => {
      expect(retrySpy).toHaveBeenCalledWith(501)
    })
    expect(toast.success).toHaveBeenCalledWith('Đã gửi yêu cầu kiểm tra lại trùng lặp.')

    const inspectButton = await screen.findByRole('button', {
      name: 'Xem câu trùng & xử lý xung đột',
    })
    await user.click(inspectButton)

    const dialog = await screen.findByRole('dialog')
    await waitFor(() => {
      expect(matchesSpy).toHaveBeenCalledWith(
        700,
        501,
        expect.objectContaining({ signal: expect.any(AbortSignal) })
      )
    })
    expect(within(dialog).getByText('#10901')).toBeInTheDocument()
  })
})
