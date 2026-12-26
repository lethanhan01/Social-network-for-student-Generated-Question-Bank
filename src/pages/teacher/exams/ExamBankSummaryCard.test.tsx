import { beforeEach, describe, expect, it, vi } from 'vitest'
import { Box } from '@mantine/core'
import { axe } from 'jest-axe'
import { render, screen, userEvent, waitFor, within } from '@test-utils'
import { examService } from '@/services/exam.service'
import { courseService } from '@/services/course.service'
import type { ExamBankSummary, SubjectResponse } from '@/types'
import { ExamBankSummaryCard } from './ExamBankSummaryCard'
import { GenerateExamModal } from './GenerateExamModal'
import { ExportQuestionBankModal } from './ExportQuestionBankModal'

vi.mock('@/services/exam.service', () => ({
  examService: {
    getExamBankSummary: vi.fn(),
    generateExam: vi.fn(),
    exportQuestions: vi.fn(),
    getMyExams: vi.fn(),
    getExamDetail: vi.fn(),
    exportExam: vi.fn(),
  },
}))

vi.mock('@/services/course.service', () => ({
  courseService: {
    getMyEnrolledClasses: vi.fn(),
  },
}))

const mockedExam = vi.mocked(examService)
const mockedCourse = vi.mocked(courseService)

const SUBJECTS: SubjectResponse[] = [
  { subject_id: 2, code: 'IT4409', name: 'Công nghệ Web' },
  { subject_id: 5, code: 'IT3011', name: 'Cấu trúc dữ liệu' },
]

const SAMPLE_SUMMARY: ExamBankSummary = {
  subject_id: 2,
  total_questions: 15,
  statistic: {
    easy_count: 4,
    medium_count: 6,
    hard_count: 3,
    unclassified_count: 2,
  },
  topics: [
    { topic_id: 101, topic_name: 'Chương 1 - HTTP', total_questions: 7 },
    { topic_id: 102, topic_name: 'Chương 2 - React', total_questions: 8 },
  ],
}

describe('ExamBankSummaryCard', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockedCourse.getMyEnrolledClasses.mockResolvedValue([
      {
        course_class_id: 52,
        class_code: '171149',
        subject_id: 2,
        subject_code: 'IT4409',
        subject_name: 'Công nghệ Web',
        total_students: 45,
      },
    ])
  })

  it('returns null and does not fetch when subjectId is missing or non-positive', () => {
    const { rerender } = render(
      <Box data-testid="summary-slot">
        <ExamBankSummaryCard />
      </Box>
    )
    expect(screen.getByTestId('summary-slot')).toBeEmptyDOMElement()

    rerender(
      <Box data-testid="summary-slot">
        <ExamBankSummaryCard subjectId={0} />
      </Box>
    )
    expect(screen.getByTestId('summary-slot')).toBeEmptyDOMElement()

    expect(mockedExam.getExamBankSummary).not.toHaveBeenCalled()
  })

  it('fetches and renders total questions, 4 difficulty counts, and topic stock badges with 0 axe violations', async () => {
    mockedExam.getExamBankSummary.mockResolvedValue(SAMPLE_SUMMARY)

    const { container } = render(<ExamBankSummaryCard subjectId={2} requestedCount={10} />)

    expect(await screen.findByText('Thống kê kho câu hỏi khả dụng')).toBeInTheDocument()
    expect(mockedExam.getExamBankSummary).toHaveBeenCalledWith(
      2,
      expect.objectContaining({ signal: expect.any(AbortSignal) })
    )

    expect(screen.getByText('Tổng số câu đã duyệt: 15')).toBeInTheDocument()
    expect(screen.getByText('Dễ: 4')).toBeInTheDocument()
    expect(screen.getByText('Trung bình: 6')).toBeInTheDocument()
    expect(screen.getByText('Khó: 3')).toBeInTheDocument()
    expect(screen.getByText('Chưa phân loại: 2')).toBeInTheDocument()

    expect(screen.getByText('Phân bổ theo chủ đề')).toBeInTheDocument()
    expect(screen.getByText('Chương 1 - HTTP: 7')).toBeInTheDocument()
    expect(screen.getByText('Chương 2 - React: 8')).toBeInTheDocument()

    expect(screen.queryByText(/lớn hơn số câu khả dụng/i)).not.toBeInTheDocument()
    expect(screen.queryByText(/chưa có câu hỏi nào trong ngân hàng đề/i)).not.toBeInTheDocument()

    expect(await axe(container)).toHaveNoViolations()
  })

  it('renders insufficient warning when requestedCount exceeds total_questions', async () => {
    mockedExam.getExamBankSummary.mockResolvedValue(SAMPLE_SUMMARY)

    const { container } = render(<ExamBankSummaryCard subjectId={2} requestedCount={25} />)

    expect(
      await screen.findByText('Số câu yêu cầu (25) lớn hơn số câu khả dụng trong kho (15).')
    ).toBeInTheDocument()
    expect(await axe(container)).toHaveNoViolations()
  })

  it('renders empty bank warning when total_questions is 0', async () => {
    mockedExam.getExamBankSummary.mockResolvedValue({
      subject_id: 5,
      total_questions: 0,
      statistic: {
        easy_count: 0,
        medium_count: 0,
        hard_count: 0,
        unclassified_count: 0,
      },
      topics: [],
    })

    const { container } = render(<ExamBankSummaryCard subjectId={5} requestedCount={20} />)

    expect(
      await screen.findByText('Môn học này hiện chưa có câu hỏi nào trong ngân hàng đề.')
    ).toBeInTheDocument()
    expect(screen.queryByText(/lớn hơn số câu khả dụng/i)).not.toBeInTheDocument()
    expect(await axe(container)).toHaveNoViolations()
  })

  it('renders error alert and retries fetching when retry button is clicked', async () => {
    const user = userEvent.setup()
    mockedExam.getExamBankSummary
      .mockRejectedValueOnce(new Error('Network error'))
      .mockResolvedValueOnce(SAMPLE_SUMMARY)

    render(<ExamBankSummaryCard subjectId={2} />)

    expect(await screen.findByText('Không tải được thống kê kho câu hỏi.')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Thử lại' }))

    expect(await screen.findByText('Tổng số câu đã duyệt: 15')).toBeInTheDocument()
    expect(mockedExam.getExamBankSummary).toHaveBeenCalledTimes(2)
  })

  it('integrates with GenerateExamModal when selecting a subject and warns on insufficient stock', async () => {
    const user = userEvent.setup()
    mockedExam.getExamBankSummary.mockResolvedValue(SAMPLE_SUMMARY)

    const { container } = render(
      <GenerateExamModal open subjects={SUBJECTS} onGenerated={vi.fn()} onClose={vi.fn()} />
    )

    const dialog = await screen.findByRole('dialog')
    const subjectInput = within(dialog).getByPlaceholderText('Chọn môn học tạo đề')
    await user.click(subjectInput)
    await user.click(await screen.findByRole('option', { name: 'IT4409 · Công nghệ Web' }))

    await waitFor(() => {
      expect(mockedExam.getExamBankSummary).toHaveBeenCalledWith(
        2,
        expect.objectContaining({ signal: expect.any(AbortSignal) })
      )
    })

    expect(await within(dialog).findByText('Tổng số câu đã duyệt: 15')).toBeInTheDocument()
    expect(within(dialog).getByText('Dễ: 4')).toBeInTheDocument()
    expect(within(dialog).getByText('Chương 1 - HTTP: 7')).toBeInTheDocument()
    // Default questionCount in GenerateExamModal is 20 > 15
    expect(
      within(dialog).getByText('Số câu yêu cầu (20) lớn hơn số câu khả dụng trong kho (15).')
    ).toBeInTheDocument()

    expect(await axe(container)).toHaveNoViolations()
  })

  it('integrates with ExportQuestionBankModal when selecting a subject', async () => {
    const user = userEvent.setup()
    mockedExam.getExamBankSummary.mockResolvedValue({
      subject_id: 5,
      total_questions: 0,
      statistic: {
        easy_count: 0,
        medium_count: 0,
        hard_count: 0,
        unclassified_count: 0,
      },
      topics: [],
    })

    const { container } = render(
      <ExportQuestionBankModal open subjects={SUBJECTS} onClose={vi.fn()} />
    )

    const dialog = await screen.findByRole('dialog')
    const subjectInput = within(dialog).getByPlaceholderText('Chọn môn học cần xuất')
    await user.click(subjectInput)
    await user.click(await screen.findByRole('option', { name: 'IT3011 · Cấu trúc dữ liệu' }))

    await waitFor(() => {
      expect(mockedExam.getExamBankSummary).toHaveBeenCalledWith(
        5,
        expect.objectContaining({ signal: expect.any(AbortSignal) })
      )
    })

    expect(await within(dialog).findByText('Tổng số câu đã duyệt: 0')).toBeInTheDocument()
    expect(
      within(dialog).getByText('Môn học này hiện chưa có câu hỏi nào trong ngân hàng đề.')
    ).toBeInTheDocument()

    expect(await axe(container)).toHaveNoViolations()
  })
})
