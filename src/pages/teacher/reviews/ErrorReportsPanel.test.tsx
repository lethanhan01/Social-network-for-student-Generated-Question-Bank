import { beforeEach, describe, expect, it, vi } from 'vitest'
import { axe } from 'jest-axe'
import { render, screen, userEvent, waitFor, within } from '@test-utils'
import { gamificationService } from '@/services/gamification.service'
import { courseService } from '@/services/course.service'
import { ErrorReportsPanel } from './ErrorReportsPanel'

vi.mock('@/services/gamification.service', () => ({
  gamificationService: {
    getErrorReportCounts: vi.fn(),
    getErrorReportGroups: vi.fn(),
    getErrorReportDetail: vi.fn(),
    reviewErrorReport: vi.fn(),
  },
}))

vi.mock('@/services/course.service', () => ({
  courseService: {
    getMyEnrolledClasses: vi.fn(),
  },
}))

const mockedGamification = vi.mocked(gamificationService)
const mockedCourse = vi.mocked(courseService)

describe('ErrorReportsPanel', () => {
  beforeEach(() => {
    vi.clearAllMocks()

    mockedCourse.getMyEnrolledClasses.mockResolvedValue([
      {
        course_class_id: 52,
        class_code: '171149',
        subject_id: 1,
        subject_code: 'IT4788',
        subject_name: 'Đa nền tảng',
      },
      {
        course_class_id: 61,
        class_code: '171150',
        subject_id: 2,
        subject_code: 'IT4409',
        subject_name: 'Công nghệ Web',
      },
    ])

    mockedGamification.getErrorReportCounts.mockResolvedValue({
      pending: 3,
      confirmed: 2,
      rejected: 1,
    })

    mockedGamification.getErrorReportGroups.mockResolvedValue({
      items: [
        {
          question_id: 801,
          subject_name: 'Công nghệ Web',
          class_code: '171150',
          content: 'Giao thức HTTP/2 hỗ trợ ghép kênh trên một kết nối TCP duy nhất đúng không?',
          report_count: 2,
          last_activity: '2026-11-20T09:30:00Z',
          confirmed_error: false,
        },
      ],
      has_more: true,
    })

    mockedGamification.getErrorReportDetail.mockResolvedValue({
      question_id: 801,
      subject_name: 'Công nghệ Web',
      class_code: '171150',
      content: 'Giao thức HTTP/2 hỗ trợ ghép kênh trên một kết nối TCP duy nhất đúng không?',
      options: [
        { key: 'A', text: 'Đúng, hỗ trợ multiplexing', is_correct: true },
        { key: 'B', text: 'Sai, mỗi request cần một kết nối mới', is_correct: false },
      ],
      explanation: 'HTTP/2 sử dụng binary framing và multiplexing.',
      confirmed_error: false,
      reports: [
        {
          report_key: 'rep-pending-1',
          description: 'Đáp án A và giải thích bị thiếu điều kiện TLS.',
          created_at: '2026-11-20T08:00:00Z',
          status: 'PENDING',
          staff_request: true,
        },
        {
          report_key: 'rep-confirmed-2',
          description: 'Lỗi chính tả ở phương án B.',
          created_at: '2026-11-19T10:00:00Z',
          status: 'CONFIRMED',
          reviewed_at: '2026-11-19T12:00:00Z',
          review_note: 'Đã xác nhận lỗi chính tả và ghi nhận sửa.',
          staff_request: false,
        },
      ],
    })

    mockedGamification.reviewErrorReport.mockResolvedValue('OK')
  })

  it('renders status counts from getErrorReportCounts and report group cards', async () => {
    render(<ErrorReportsPanel />)

    expect(await screen.findByText('Chờ duyệt (3)')).toBeInTheDocument()
    expect(screen.getByText('Đã xác nhận (2)')).toBeInTheDocument()
    expect(screen.getByText('Đã từ chối (1)')).toBeInTheDocument()
    expect(
      await screen.findByText(
        'Giao thức HTTP/2 hỗ trợ ghép kênh trên một kết nối TCP duy nhất đúng không?'
      )
    ).toBeInTheDocument()
    expect(screen.getByText('2 lượt báo lỗi')).toBeInTheDocument()
  })

  it('updates getErrorReportGroups params on status, class, search changes and resets page to 0', async () => {
    const user = userEvent.setup()
    render(<ErrorReportsPanel />)

    await screen.findByText('2 lượt báo lỗi')
    expect(mockedGamification.getErrorReportGroups).toHaveBeenCalledWith(
      { status: 'PENDING', class_id: undefined, q: undefined, page: 0 },
      expect.objectContaining({ signal: expect.any(AbortSignal) })
    )

    // Go to next page (page = 1)
    await user.click(screen.getByRole('button', { name: /trang sau/i }))
    await waitFor(() => {
      expect(mockedGamification.getErrorReportGroups).toHaveBeenCalledWith(
        { status: 'PENDING', class_id: undefined, q: undefined, page: 1 },
        expect.anything()
      )
    })

    // Switch status -> resets page to 0
    await user.click(screen.getByText('Đã xác nhận (2)'))
    await waitFor(() => {
      expect(mockedGamification.getErrorReportGroups).toHaveBeenCalledWith(
        { status: 'CONFIRMED', class_id: undefined, q: undefined, page: 0 },
        expect.anything()
      )
    })

    // Go to page 1 again, then pick a class -> resets page to 0
    await user.click(screen.getByRole('button', { name: /trang sau/i }))
    await waitFor(() => {
      expect(mockedGamification.getErrorReportGroups).toHaveBeenCalledWith(
        { status: 'CONFIRMED', class_id: undefined, q: undefined, page: 1 },
        expect.anything()
      )
    })

    const classSelect = screen.getByPlaceholderText(/lọc theo lớp học phần/i)
    await user.click(classSelect)
    await user.click(await screen.findByText('171150 · Công nghệ Web'))
    await waitFor(() => {
      expect(mockedGamification.getErrorReportGroups).toHaveBeenCalledWith(
        { status: 'CONFIRMED', class_id: 61, q: undefined, page: 0 },
        expect.anything()
      )
    })

    // Go to page 1 again, then type search query -> debounced call with q & page 0
    await user.click(screen.getByRole('button', { name: /trang sau/i }))
    await waitFor(() => {
      expect(mockedGamification.getErrorReportGroups).toHaveBeenCalledWith(
        { status: 'CONFIRMED', class_id: 61, q: undefined, page: 1 },
        expect.anything()
      )
    })

    const searchInput = screen.getByPlaceholderText(/tìm theo nội dung câu hỏi/i)
    await user.type(searchInput, 'HTTP/2')
    await waitFor(
      () => {
        expect(mockedGamification.getErrorReportGroups).toHaveBeenCalledWith(
          { status: 'CONFIRMED', class_id: 61, q: 'HTTP/2', page: 0 },
          expect.anything()
        )
      },
      { timeout: 1500 }
    )
  })

  it('opens detail modal, approves PENDING report with notes, and keeps reviewed report read-only', async () => {
    const user = userEvent.setup()
    render(<ErrorReportsPanel />)

    await user.click(await screen.findByRole('button', { name: /xem & xử lý/i }))

    const dialog = await screen.findByRole('dialog')
    await waitFor(() => {
      expect(mockedGamification.getErrorReportDetail).toHaveBeenCalledWith(
        801,
        expect.objectContaining({ signal: expect.any(AbortSignal) })
      )
    })

    expect(await within(dialog).findByText('Danh sách phiếu báo lỗi (2)')).toBeInTheDocument()
    expect(within(dialog).getByText('Yêu cầu rà soát từ GV')).toBeInTheDocument()
    expect(within(dialog).getByText('Đúng, hỗ trợ multiplexing').closest('[data-correct]')).toHaveAttribute(
      'data-correct',
      'true'
    )

    // Already-reviewed report shows read-only note and reviewedAt, with only ONE set of review buttons (for the PENDING report)
    expect(
      within(dialog).getByText('Đã xác nhận lỗi chính tả và ghi nhận sửa.')
    ).toBeInTheDocument()
    expect(within(dialog).getByText(/đã duyệt lúc/i)).toBeInTheDocument()
    expect(within(dialog).getAllByRole('button', { name: /xác nhận câu hỏi lỗi/i })).toHaveLength(1)
    expect(within(dialog).getAllByRole('button', { name: /từ chối báo lỗi/i })).toHaveLength(1)

    // Enter note and approve PENDING report
    const notesBox = within(dialog).getByLabelText(/ghi chú phản hồi/i)
    await user.type(notesBox, 'Đúng là cần bổ sung giải thích TLS.')
    await user.click(within(dialog).getByRole('button', { name: /xác nhận câu hỏi lỗi/i }))

    await waitFor(() => {
      expect(mockedGamification.reviewErrorReport).toHaveBeenCalledWith(801, {
        report_key: 'rep-pending-1',
        confirmed: true,
        notes: 'Đúng là cần bổ sung giải thích TLS.',
      })
    })
  })

  it('rejects a PENDING report with confirmed: false and undefined notes when blank', async () => {
    const user = userEvent.setup()
    render(<ErrorReportsPanel />)

    await user.click(await screen.findByRole('button', { name: /xem & xử lý/i }))
    const dialog = await screen.findByRole('dialog')
    await within(dialog).findByText('Danh sách phiếu báo lỗi (2)')

    await user.click(within(dialog).getByRole('button', { name: /từ chối báo lỗi/i }))

    await waitFor(() => {
      expect(mockedGamification.reviewErrorReport).toHaveBeenCalledWith(801, {
        report_key: 'rep-pending-1',
        confirmed: false,
        notes: undefined,
      })
    })
  })

  it('passes jest-axe with zero accessibility violations', async () => {
    const { container } = render(<ErrorReportsPanel />)
    await screen.findByText('Chờ duyệt (3)')
    await screen.findByText('2 lượt báo lỗi')

    expect(await axe(container)).toHaveNoViolations()
  })
})
