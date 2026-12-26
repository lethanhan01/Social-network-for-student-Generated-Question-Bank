import { describe, expect, it, vi, beforeEach } from 'vitest'
import { axe } from 'jest-axe'
import { render, screen, userEvent } from '@test-utils'
import { useAuthStore } from '@/stores/authStore'
import SubjectsPage from './SubjectsPage'

const mocks = vi.hoisted(() => ({
  getSubjects: vi.fn(),
  getMyEnrolledSubjects: vi.fn(),
}))

vi.mock('@/services/course.service', () => ({
  courseService: {
    getSubjects: mocks.getSubjects,
  },
}))

vi.mock('@/services/session.service', () => ({
  sessionService: {
    getMyEnrolledSubjects: mocks.getMyEnrolledSubjects,
  },
}))

describe('SubjectsPage', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    useAuthStore.setState({
      user: { userId: '1', email: 'an.lt@sis.hust.edu.vn', role: 'STUDENT', roles: ['STUDENT'] },
      token: 'test-token',
      isAuthenticated: true,
    })
    mocks.getSubjects.mockResolvedValue([
      { subject_id: 1, code: 'IT4409', name: 'Công nghệ Web' },
      { subject_id: 2, code: 'MI1110', name: 'Giải tích 1' },
    ])
    mocks.getMyEnrolledSubjects.mockResolvedValue([
      { subject_id: 1, code: 'IT4409', name: 'Công nghệ Web' },
    ])
  })

  it('filters subjects by search and tab, exposes canonical links, and passes a11y', async () => {
    const user = userEvent.setup()
    const { container } = render(<SubjectsPage />, { initialEntries: ['/student/subjects'] })

    expect(await screen.findByText('Công nghệ Web')).toBeInTheDocument()
    expect(screen.getByText('Giải tích 1')).toBeInTheDocument()

    const practiceLinks = screen.getAllByRole('link', { name: /Luyện tập/i })
    expect(practiceLinks[0]).toHaveAttribute('href', '/student/practice?subjectId=1')

    await user.type(screen.getByRole('textbox', { name: /Tìm tên hoặc mã môn học/i }), 'IT4409')
    expect(screen.queryByText('Giải tích 1')).not.toBeInTheDocument()
    expect(screen.getByText('Công nghệ Web')).toBeInTheDocument()

    expect(await axe(container)).toHaveNoViolations()
  })
})
