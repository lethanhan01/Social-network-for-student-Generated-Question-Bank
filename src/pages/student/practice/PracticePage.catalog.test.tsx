import { describe, it, expect, vi, beforeEach } from 'vitest'
import { axe } from 'jest-axe'
import { Route, Routes } from 'react-router-dom'
import { render, screen, userEvent, waitFor, within } from '@test-utils'
import PracticePage from './PracticePage'
import { sessionService } from '@/services/session.service'
import { courseService } from '@/services/course.service'

vi.mock('@/services/session.service', () => ({
  sessionService: {
    getPracticeCatalog: vi.fn(),
    getMySubmissions: vi.fn(),
  },
}))

vi.mock('@/services/course.service', () => ({
  courseService: {
    getSubjects: vi.fn(),
  },
}))

const mockSessionService = vi.mocked(sessionService)
const mockCourseService = vi.mocked(courseService)

function renderCatalog(initialEntry = '/student/practice') {
  return render(
    <Routes>
      <Route path="/student/practice" element={<PracticePage />} />
      <Route path="/student/practice/:sessionId" element={<PracticePage />} />
    </Routes>,
    { initialEntries: [initialEntry] }
  )
}

describe('PracticePage catalog', () => {
  beforeEach(() => {
    vi.clearAllMocks()

    mockCourseService.getSubjects.mockResolvedValue([
      { subject_id: 10, code: 'IT3011', name: 'Cấu trúc dữ liệu và giải thuật' },
      { subject_id: 20, code: 'MI1111', name: 'Giải tích 1' },
    ])

    mockSessionService.getPracticeCatalog.mockResolvedValue({
      contents: [
        {
          session_id: 101,
          title: 'Ôn tập Cây nhị phân',
          content: 'Tổng hợp câu hỏi về duyệt cây và cân bằng AVL',
          subject_code: 'IT3011',
          subject_name: 'Cấu trúc dữ liệu và giải thuật',
          question_counts: 15,
          react_count: 12,
          comment_count: 4,
        },
      ],
      pagination: { has_next: false },
    })

    mockSessionService.getMySubmissions.mockResolvedValue({
      contents: [
        {
          session_id: 201,
          title: 'Đề giải tích tuần 2 của tôi',
          content: 'Bài tập giới hạn dãy số',
          subject_id: 20,
          subject_code: 'MI1111',
          subject_name: 'Giải tích 1',
          question_counts: 8,
          react_count: 3,
          comment_count: 1,
        },
      ],
      pagination: { has_next: false },
    })
  })

  it('defaults to public catalog, calls getPracticeCatalog only, renders metadata, and passes a11y', async () => {
    const { container } = renderCatalog()

    const titleHeading = await screen.findByRole('heading', { name: 'Ôn tập Cây nhị phân' })
    const card = titleHeading.closest('article')
    expect(card).not.toBeNull()
    const cardScope = within(card as HTMLElement)
    expect(cardScope.getByText(/IT3011/)).toBeInTheDocument()
    expect(cardScope.getByText('15 câu hỏi')).toBeInTheDocument()
    expect(
      cardScope.getByText('Tổng hợp câu hỏi về duyệt cây và cân bằng AVL')
    ).toBeInTheDocument()
    expect(cardScope.getByText('12')).toBeInTheDocument()
    expect(cardScope.getByText('4')).toBeInTheDocument()

    expect(mockSessionService.getPracticeCatalog).toHaveBeenCalledWith(
      expect.objectContaining({
        limit: 12,
        subject_id: undefined,
        q: undefined,
        cursor: undefined,
      }),
      expect.objectContaining({ signal: expect.any(AbortSignal) })
    )
    expect(mockSessionService.getMySubmissions).not.toHaveBeenCalled()

    expect(await axe(container)).toHaveNoViolations()
  })

  it('debounces search query and passes q and subject_id to getPracticeCatalog', async () => {
    const user = userEvent.setup()
    renderCatalog()

    expect(await screen.findByText('Ôn tập Cây nhị phân')).toBeInTheDocument()

    const searchInput = screen.getByRole('textbox', { name: 'Tìm kiếm bộ đề luyện tập...' })
    await user.type(searchInput, 'cây nhị phân')

    await waitFor(
      () => {
        expect(mockSessionService.getPracticeCatalog).toHaveBeenCalledWith(
          expect.objectContaining({
            q: 'cây nhị phân',
            limit: 12,
          }),
          expect.anything()
        )
      },
      { timeout: 2000 }
    )

    const subjectSelect = screen.getByRole('combobox', { name: 'Lọc theo môn học' })
    await user.click(subjectSelect)
    const subjectOption = await screen.findByRole('option', {
      name: /IT3011.*Cấu trúc dữ liệu và giải thuật/,
    })
    await user.click(subjectOption)

    await waitFor(() => {
      expect(mockSessionService.getPracticeCatalog).toHaveBeenCalledWith(
        expect.objectContaining({
          q: 'cây nhị phân',
          subject_id: 10,
          limit: 12,
        }),
        expect.anything()
      )
    })

    await user.click(screen.getByRole('button', { name: 'Đóng' }))
    await waitFor(
      () => {
        expect(mockSessionService.getPracticeCatalog).toHaveBeenLastCalledWith(
          expect.objectContaining({
            q: undefined,
            subject_id: 10,
            limit: 12,
          }),
          expect.anything()
        )
      },
      { timeout: 2000 }
    )
  })

  it('switches to My Sessions tab and calls getMySubmissions with status RESOLVED', async () => {
    const user = userEvent.setup()
    renderCatalog()

    expect(await screen.findByText('Ôn tập Cây nhị phân')).toBeInTheDocument()

    await user.click(screen.getByText('Đề của tôi'))

    expect(await screen.findByText('Đề giải tích tuần 2 của tôi')).toBeInTheDocument()
    expect(mockSessionService.getMySubmissions).toHaveBeenCalledWith(
      expect.objectContaining({
        status: 'RESOLVED',
      }),
      expect.objectContaining({ signal: expect.any(AbortSignal) })
    )
  })

  it('loads the next page with cursor when clicking Load More', async () => {
    const user = userEvent.setup()
    mockSessionService.getPracticeCatalog
      .mockResolvedValueOnce({
        contents: [
          {
            session_id: 101,
            title: 'Bộ đề trang 1',
            subject_code: 'IT3011',
            subject_name: 'Cấu trúc dữ liệu và giải thuật',
            question_counts: 10,
          },
        ],
        pagination: { has_next: true, after: 42 },
      })
      .mockResolvedValueOnce({
        contents: [
          {
            session_id: 102,
            title: 'Bộ đề trang 2',
            subject_code: 'MI1111',
            subject_name: 'Giải tích 1',
            question_counts: 12,
          },
        ],
        pagination: { has_next: false },
      })

    renderCatalog()

    expect(await screen.findByText('Bộ đề trang 1')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Xem thêm' }))

    expect(await screen.findByText('Bộ đề trang 2')).toBeInTheDocument()
    expect(mockSessionService.getPracticeCatalog).toHaveBeenLastCalledWith(
      expect.objectContaining({
        cursor: '42',
        limit: 12,
      }),
      expect.anything()
    )
  })
})
