import { render, screen } from '@test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import i18n from '@/lib/i18n'
import { gamificationService } from '@/services/gamification.service'
import { useAuthStore } from '@/stores/authStore'
import { SocialLeftSidebar } from './SocialLeftSidebar'
import type { ProfileResponse } from '@/types'

vi.mock('@/services/gamification.service', () => ({
  gamificationService: {
    getLeaderboard: vi.fn(),
  },
}))

const mockUser: ProfileResponse = {
  user_id: 1,
  email: 'student@sis.hust.edu.vn',
  full_name: 'Nguyễn Văn An',
  student_lecturer_code: '20201234',
  role: 'STUDENT',
  bio: 'Sinh viên CNTT HUST',
}

const mockLecturer: ProfileResponse = {
  user_id: 2,
  email: 'lecturer@hust.edu.vn',
  full_name: 'TS. Trần Thị Bình',
  student_lecturer_code: 'GV0012',
  role: 'LECTURER',
}

describe('SocialLeftSidebar', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    useAuthStore.setState({ user: null, token: null, isAuthenticated: false, hasHydrated: true })
    vi.mocked(gamificationService.getLeaderboard).mockResolvedValue({
      entries: [
        { rank: 1, user_id: 11, full_name: 'Trần Minh Quân', total_points: 2450 },
      ],
      my_rank: { rank: 5, full_name: 'Nguyễn Văn An', total_points: 800 },
    })
  })

  afterEach(async () => {
    await i18n.changeLanguage('vi')
  })

  it('renders user summary with full name, student code and role badge', () => {
    render(<SocialLeftSidebar user={mockUser} />, { initialEntries: ['/feed'] })

    expect(screen.getByText('Nguyễn Văn An')).toBeInTheDocument()
    expect(screen.getByText(/MSSV: 20201234/i)).toBeInTheDocument()
    expect(screen.getByText('Sinh viên')).toBeInTheDocument()
    expect(screen.getByText(/Sinh viên CNTT HUST/i)).toBeInTheDocument()
  })

  it('renders student-only feature shortcuts links without subject filter section', () => {
    render(<SocialLeftSidebar user={mockUser} />, { initialEntries: ['/feed'] })

    const shortcutsNav = screen.getByRole('navigation', { name: /^lối tắt$/i })
    expect(shortcutsNav).toBeInTheDocument()

    expect(screen.queryByRole('link', { name: /tất cả bảng tin/i })).not.toBeInTheDocument()
    expect(screen.queryByRole('region', { name: /môn học theo dõi/i })).not.toBeInTheDocument()
    expect(screen.getByRole('link', { name: /tổng quan học tập/i })).toHaveAttribute(
      'href',
      '/student/dashboard'
    )
    expect(screen.getByRole('link', { name: /luyện đề thi/i })).toHaveAttribute(
      'href',
      '/student/practice'
    )
    expect(screen.getByRole('link', { name: /đề xuất câu hỏi/i })).toHaveAttribute(
      'href',
      '/student/proposals'
    )
    expect(screen.getByRole('link', { name: /điểm danh & vinh danh/i })).toHaveAttribute(
      'href',
      '/student/gamification/leaderboard'
    )
    expect(screen.getByRole('heading', { name: 'Bảng vinh danh' })).toBeInTheDocument()
    expect(gamificationService.getLeaderboard).toHaveBeenCalledWith(
      { type: 'ALL_TIME', limit: 3 },
      expect.objectContaining({ signal: expect.any(AbortSignal) })
    )
    expect(screen.queryByRole('link', { name: /tìm kiếm toàn cục/i })).not.toBeInTheDocument()
    expect(screen.queryByRole('link', { name: /báo cáo vi phạm/i })).not.toBeInTheDocument()
  })

  it('renders lecturer-only feature shortcuts links without student routes', () => {
    render(<SocialLeftSidebar user={mockLecturer} />, { initialEntries: ['/feed'] })

    const shortcutsNav = screen.getByRole('navigation', { name: /^lối tắt$/i })
    const shortcutLinks = Array.from(shortcutsNav.querySelectorAll('a'))
    expect(shortcutLinks.map((link) => link.getAttribute('href'))).toEqual([
      '/teacher/dashboard',
      '/teacher/classes',
      '/teacher/reviews',
      '/teacher/exams',
      '/friends',
    ])

    expect(screen.queryByRole('link', { name: /tất cả bảng tin/i })).not.toBeInTheDocument()
    expect(screen.getByRole('link', { name: /tổng quan giảng dạy/i })).toHaveAttribute(
      'href',
      '/teacher/dashboard'
    )
    expect(screen.getByRole('link', { name: /lớp học phần/i })).toHaveAttribute(
      'href',
      '/teacher/classes'
    )
    expect(screen.getByRole('link', { name: /thẩm định câu hỏi/i })).toHaveAttribute(
      'href',
      '/teacher/reviews'
    )
    expect(screen.getByRole('link', { name: /ngân hàng đề thi/i })).toHaveAttribute(
      'href',
      '/teacher/exams'
    )
    expect(screen.getByRole('link', { name: /bạn bè & kết nối/i })).toHaveAttribute(
      'href',
      '/friends'
    )
    expect(screen.queryByRole('link', { name: /thông báo/i })).not.toBeInTheDocument()
    expect(screen.queryByRole('link', { name: /báo cáo vi phạm/i })).not.toBeInTheDocument()
    expect(screen.queryByRole('link', { name: /tìm kiếm toàn cục/i })).not.toBeInTheDocument()
    expect(screen.queryByRole('link', { name: /điểm danh & vinh danh/i })).not.toBeInTheDocument()
    expect(screen.queryByRole('link', { name: /luyện đề thi/i })).not.toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: 'Bảng vinh danh' })).not.toBeInTheDocument()
    expect(gamificationService.getLeaderboard).not.toHaveBeenCalled()
  })

  it('renders bilingual Japanese labels when language is switched to ja', async () => {
    await i18n.changeLanguage('ja')
    render(<SocialLeftSidebar user={mockUser} />, { initialEntries: ['/feed'] })

    expect(screen.getByRole('navigation', { name: 'ショートカット' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: '学習概要' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: '模擬試験・演習' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: '問題提案' })).toBeInTheDocument()
  })
})
