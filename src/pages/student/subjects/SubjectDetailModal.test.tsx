import { beforeEach, describe, expect, it, vi } from 'vitest'
import { axe } from 'jest-axe'
import { Box } from '@mantine/core'
import { render, screen, userEvent, waitFor } from '@test-utils'
import { useAuthStore } from '@/stores/authStore'
import { SubjectDetailModal } from './SubjectDetailModal'
import SubjectsPage from './SubjectsPage'
import type { SubjectResponse, TopicResponse, VideoPostItemDto } from '@/types'

const mocks = vi.hoisted(() => ({
  getSubjects: vi.fn(),
  getSubjectTopics: vi.fn(),
  getMyEnrolledSubjects: vi.fn(),
  getVideoPosts: vi.fn(),
}))

vi.mock('@/services/course.service', () => ({
  courseService: {
    getSubjects: mocks.getSubjects,
    getSubjectTopics: mocks.getSubjectTopics,
  },
}))

vi.mock('@/services/session.service', () => ({
  sessionService: {
    getMyEnrolledSubjects: mocks.getMyEnrolledSubjects,
  },
}))

vi.mock('@/services/post.service', () => ({
  postService: {
    getVideoPosts: mocks.getVideoPosts,
  },
}))

const sampleSubject: SubjectResponse = {
  subject_id: 42,
  code: 'IT4409',
  name: 'Công nghệ Web',
}

const sampleTopics: TopicResponse[] = [
  { id: 1, name: 'Chương 1 - HTTP và REST', active: true },
  { id: 2, name: 'Chương 2 - HTML cũ', active: false },
]

const sampleVideoPost: VideoPostItemDto = {
  post_id: 901,
  content: 'Bài giảng tuần 3: Kiến trúc React SPA và TanStack Query',
  subject_id: 42,
  subject_code: 'IT4409',
  subject_name: 'Công nghệ Web',
  react_count: 12,
  comment_count: 3,
  author: {
    user_id: 7,
    full_name: 'TS. Nguyễn Văn Giảng',
  },
  created_at: '2026-03-10T08:00:00Z',
}

describe('SubjectDetailModal', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    useAuthStore.setState({
      user: {
        userId: '1',
        user_id: 1,
        email: 'an.lt@sis.hust.edu.vn',
        role: 'STUDENT',
        roles: ['STUDENT'],
      },
      token: 'test-token',
      isAuthenticated: true,
    })
    mocks.getSubjects.mockResolvedValue([sampleSubject])
    mocks.getMyEnrolledSubjects.mockResolvedValue([sampleSubject])
    mocks.getSubjectTopics.mockResolvedValue(sampleTopics)
    mocks.getVideoPosts.mockResolvedValue({
      items: [sampleVideoPost],
      pagination: { has_more: false },
    })
  })

  it('does not fetch topics or video posts before modal is opened', () => {
    render(<SubjectDetailModal subject={null} onClose={vi.fn()} />, {
      initialEntries: ['/student/subjects'],
    })

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(mocks.getSubjectTopics).not.toHaveBeenCalled()
    expect(mocks.getVideoPosts).not.toHaveBeenCalled()
  })

  it('fetches subject topics when opened and renders active/inactive topics without fetching videos yet', async () => {
    const { container } = render(
      <SubjectDetailModal subject={sampleSubject} onClose={vi.fn()} />,
      { initialEntries: ['/student/subjects'] }
    )

    expect(await screen.findByText('Chương 1 - HTTP và REST')).toBeInTheDocument()
    expect(screen.getByText('Chương 2 - HTML cũ')).toBeInTheDocument()
    expect(screen.getByText('Đã ẩn')).toBeInTheDocument()
    expect(mocks.getSubjectTopics).toHaveBeenCalledWith(
      42,
      expect.objectContaining({ signal: expect.any(AbortSignal) })
    )
    expect(mocks.getVideoPosts).not.toHaveBeenCalled()

    expect(await axe(container)).toHaveNoViolations()
  })

  it('switches to Videos tab, calls getVideoPosts with subject_id, and renders PostCard', async () => {
    const user = userEvent.setup()
    const { container } = render(
      <SubjectDetailModal subject={sampleSubject} onClose={vi.fn()} />,
      { initialEntries: ['/student/subjects'] }
    )

    expect(await screen.findByText('Chương 1 - HTTP và REST')).toBeInTheDocument()

    await user.click(screen.getByRole('tab', { name: 'Video bài giảng' }))

    expect(
      await screen.findByText('Bài giảng tuần 3: Kiến trúc React SPA và TanStack Query')
    ).toBeInTheDocument()
    expect(screen.getByText('TS. Nguyễn Văn Giảng')).toBeInTheDocument()

    await waitFor(() => {
      expect(mocks.getVideoPosts).toHaveBeenCalledWith(
        expect.objectContaining({ subject_id: 42, limit: 10 }),
        expect.objectContaining({ signal: expect.any(AbortSignal) })
      )
    })

    expect(await axe(container)).toHaveNoViolations()
  })

  it('opens SubjectDetailModal from SubjectsPage without prefetching before click', async () => {
    const user = userEvent.setup()
    const { container } = render(
      <Box component="main">
        <SubjectsPage />
      </Box>,
      { initialEntries: ['/student/subjects'] }
    )

    expect(await screen.findByText('Công nghệ Web')).toBeInTheDocument()
    expect(mocks.getSubjectTopics).not.toHaveBeenCalled()
    expect(mocks.getVideoPosts).not.toHaveBeenCalled()

    await user.click(screen.getByRole('button', { name: 'Chủ đề & Video' }))

    expect(await screen.findByText('Chương 1 - HTTP và REST')).toBeInTheDocument()
    expect(mocks.getSubjectTopics).toHaveBeenCalledWith(
      42,
      expect.objectContaining({ signal: expect.any(AbortSignal) })
    )

    expect(await axe(container)).toHaveNoViolations()
  })
})
